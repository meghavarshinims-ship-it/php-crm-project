<?php

namespace App\Services;

use App\Models\Billing;
use App\Models\Invoice;
use App\Models\StripeLog;
use App\Models\Company;
use App\Models\Employee;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use App\Mail\InvoiceMail;
use Carbon\Carbon;
use Illuminate\Http\Request;

class BillingService
{
    // Fetch and list the billing entries with associated companies
    public function listBillings(Request $request)
    {
        $billings = Billing::with(['company' => function ($query) {
            $query->select('id', 'name', 'email');
        }])
        ->when($request->search, function ($query, $search) {
            $query->where(function ($q) use ($search) {
                $q->whereHas('company', fn($q2) => $q2->where('name', 'like', "%$search%"))
                  ->orWhere('billing_type', 'like', "%$search%")
                  ->orWhere('billing_frequency', 'like', "%$search%")
                  ->orWhere('billing_date', 'like', "%$search%")
                  ->orWhere('billing_month', 'like', "%$search%")
                  ->orWhere('billing_due_days', 'like', "%$search%")
                  ->orWhere('cost', 'like', "%$search%")
                  ->orWhere('created_at', 'like', "%$search%");
            });
        })
        ->when($request->created_at_range, function ($query) use ($request) {
            $dates = explode(' to ', $request->created_at_range);
            if (count($dates) === 2) {
                $query->whereBetween(DB::raw('DATE(created_at)'), [
                    date('Y-m-d', strtotime($dates[0])),
                    date('Y-m-d', strtotime($dates[1]))
                ]);
            }
        })
        ->orderBy('created_at', 'desc')
        ->paginate($request->per_page ?? 10);

        // Transform and return the data
        $billings->getCollection()->transform(function ($billing) {
            return [
                'id' => $billing->id,
                'company_id' => $billing->company_id,
                'billing_frequency' => $billing->billing_frequency,
                'billing_type' => $billing->billing_type,
                'cost' => $billing->cost,
                'billing_month' => $billing->billing_month,
                'billing_date' => $billing->billing_date,
                'billing_due_days' => $billing->billing_due_days,
                'tax_percentage' => $billing->tax_percentage,
                'invoice_notes' => $billing->invoice_notes,
                'created_at' => $billing->created_at,
                'updated_at' => $billing->updated_at,
                'company_name' => $billing->company->name ?? 'N/A',
            ];
        });

        return $billings;
    }

public function createBilling(Request $request)
{
    return DB::transaction(function () use ($request) {
        try {
            $data = $request->validated();

            Log::info('Billing creation data:', $data);

            // Fetch company
            $company = Company::find($data['company_id']);
            if (!$company) {
                throw new \Exception("Company not found");
            }

            // ✅ Determine billing users count
            if ($company->reseller_id) {
                // Company belongs to reseller → count companies under this reseller
                $billingUsers = Company::where('reseller_id', $company->reseller_id)->count();
            } 

            // Prepare billing data
            $billingData = [
                'company_id' => $data['company_id'],
                'billing_frequency' => $data['billing_frequency'] ?? null,
                'billing_type' => $data['billing_type'] ?? null,
                'cost' => $data['cost'] ?? 0.00,
                'billing_month' => $data['billing_month'] ?? 1,
                'billing_date' => $data['billing_date'] ?? 1,
                'billing_due_days' => $data['billing_due_days'] ?? 1,
                'tax_percentage' => $data['tax_percentage'] ?? 0.00,
                'invoice_notes' => $data['invoice_notes'] ?? null,
                'billing_users' => $billingUsers, // ✅ Now it's defined
                'dcshrm_share' => 0,
                'partner_share' => 0,
                'stop_generating_invoice' => 0,
                'deleted_id' => 0,
            ];

            Log::info('Final billing data for creation:', $billingData);

            $billing = Billing::create($billingData);

            Log::info('Billing created successfully:', ['id' => $billing->id]);

            // Create invoice for new billing
            $invoice = $this->createInvoice($data, $company);

            // ✅ Generate Stripe payment link BEFORE sending email
            $stripeLink = null;
            try {
                $stripeResult = $this->processStripeCheckout($invoice->id);
                $stripeLink = $stripeResult['checkout_url'] ?? null;
                Log::info("🔄 Stripe link generated for new invoice:", [
                    'stripe_link' => $stripeLink,
                    'invoice_id' => $invoice->id
                ]);
            } catch (\Exception $e) {
                Log::error("❌ Failed to generate Stripe link: " . $e->getMessage());
            }

            // Add Stripe link to data for email
            $emailData = array_merge($data, [
                'stripe_payment_link' => $stripeLink
            ]);

            // Send invoice email
            if ($invoice) {
                $this->sendInvoiceMail($invoice, $company, $emailData);
            }

            return [
                'billing' => $billing->load('company'),
                'invoice' => $invoice,
                'stripe_payment_link' => $stripeLink,
                                'billing_users' => $billingUsers // Return for confirmation

            ];
        } catch (\Exception $e) {
            Log::error('Billing creation failed: ' . $e->getMessage());
            Log::error('Stack trace: ' . $e->getTraceAsString());
            throw new \Exception("Failed to create billing: " . $e->getMessage());
        }
    });
}

    // Show a specific billing entry
    public function showBilling($id)
    {
        return Billing::with('company')->findOrFail($id);
    }

public function updateBilling(Request $request, $id)
{
    return DB::transaction(function () use ($request, $id) {
        try {
            $billing = Billing::findOrFail($id);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            throw new \Exception("Billing record with ID {$id} not found.");
        }

        // Store original values for comparison
        $originalCost = $billing->cost;
        $originalTax = $billing->tax_percentage;
        $originalBillingType = $billing->billing_type;
        $originalBillingFrequency = $billing->billing_frequency;

        $data = $request->validated();

        // Update billing data
        $updateData = [
            'company_id' => $data['company_id'],
            'billing_frequency' => $data['billing_frequency'] ?? null,
            'billing_type' => $data['billing_type'] ?? null,
            'cost' => $data['cost'] ?? 0.00,
            'billing_month' => $data['billing_month'] ?? 1,
            'billing_date' => $data['billing_date'] ?? 1,
            'billing_due_days' => $data['billing_due_days'] ?? 1,
            'tax_percentage' => $data['tax_percentage'] ?? 0.00,
            'invoice_notes' => $data['invoice_notes'] ?? null,
        ];

        $billing->update($updateData);

        $invoice = null;

        // Create new invoice only if critical fields changed
        if (
            $originalCost != $data['cost'] ||
            $originalTax != ($data['tax_percentage'] ?? 0) ||
            $originalBillingType !== $data['billing_type'] ||
            $originalBillingFrequency !== $data['billing_frequency']
        ) {
            $company = Company::find($data['company_id']);
            if ($company) {
                $invoice = $this->createInvoice($data, $company);
                
                // ✅ Generate Stripe payment link for updated invoice
                $stripeLink = null;
                try {
                    $stripeResult = $this->processStripeCheckout($invoice->id);
                    $stripeLink = $stripeResult['checkout_url'] ?? null;
                    Log::info("🔄 Stripe link generated for updated invoice:", [
                        'stripe_link' => $stripeLink,
                        'invoice_id' => $invoice->id
                    ]);
                } catch (\Exception $e) {
                    Log::error("❌ Failed to generate Stripe link: " . $e->getMessage());
                }

                // Add Stripe link to data for email
                $emailData = array_merge($data, [
                    'stripe_payment_link' => $stripeLink
                ]);
                
                // Send invoice email if new invoice created
                if ($invoice) {
                    $this->sendInvoiceMail($invoice, $company, $emailData);
                }
            }
        }

        return [
            'billing' => $billing,
            'invoice_updated' => !is_null($invoice)
        ];
    });
}
    // Delete a billing record
    public function deleteBilling($id)
    {
        $billing = Billing::findOrFail($id);
        $billing->delete();
        return true;
    }

    // Get form data for billing creation
    public function getFormData($reseller_id)
    {

   
        // Get active companies for the dropdown
       $companies = DB::table('companies as c')
        ->leftJoin('employees as e', 'e.company_id', '=', 'c.id')
        ->select('c.id', 'c.name', DB::raw('COUNT(e.id) as employees_count'))
         ->when($reseller_id, function ($query) use ($reseller_id) {
            return $query->where('c.reseller_id', $reseller_id);  // ✅ filter if reseller_id provided
         })
        ->groupBy('c.id', 'c.name')
        ->orderBy('c.name', 'asc')
        ->get();



        $billingFrequencyOptions = [
            ['value' => 'monthly', 'label' => 'Monthly'],
            ['value' => 'quarterly', 'label' => 'Quarterly'],
            ['value' => 'yearly', 'label' => 'Yearly'],
        ];

        $billingTypeOptions = [
            ['value' => 'flat', 'label' => 'Flat Rate'],
            ['value' => 'employee', 'label' => 'Per Employee'],
        ];

        $months = [
            ['value' => 1, 'label' => 'January'],
            ['value' => 2, 'label' => 'February'],
            ['value' => 3, 'label' => 'March'],
            ['value' => 4, 'label' => 'April'],
            ['value' => 5, 'label' => 'May'],
            ['value' => 6, 'label' => 'June'],
            ['value' => 7, 'label' => 'July'],
            ['value' => 8, 'label' => 'August'],
            ['value' => 9, 'label' => 'September'],
            ['value' => 10, 'label' => 'October'],
            ['value' => 11, 'label' => 'November'],
            ['value' => 12, 'label' => 'December'],
        ];

        return [
            'companies' => $companies,
            'billing_frequency_options' => $billingFrequencyOptions,
            'billing_type_options' => $billingTypeOptions,
            'months' => $months,
        ];
    }
    

 public function getCompanies()
{
    $companies = DB::table('companies as c')
        ->leftJoin('employees as e', function($join) {
            $join->on('e.company_id', '=', 'c.id')
                 ->whereNull('e.deleted_at'); // Exclude deleted employees
        })
        ->select('c.id', 'c.name', DB::raw('COUNT(e.id) as number_of_count'))
        ->whereNull('c.reseller_id') // Only companies without reseller
        ->whereNull('c.deleted_at') // Exclude soft deleted companies
        ->groupBy('c.id', 'c.name')
        ->orderBy('c.name', 'asc')
        ->get();
 
    return response()->json([
        'data' => $companies
    ]);
}
 
 
 
// Alternative: Get all resellers (if you have a separate resellers table)
public function getResellers()
{
    $resellers = DB::table('resellers')
        ->select(
            'id',
            'name',
            DB::raw('(SELECT COUNT(*) FROM companies WHERE companies.reseller_id = resellers.id AND companies.deleted_at IS NULL) as number_of_count')
        )
        ->whereNull('deleted_at') // Exclude soft deleted resellers
        ->orderBy('name', 'asc')
        ->get();
 
    return ['data' => $resellers];
}

// Get resellers and their related companies
public function getResellersWithCompanies()
{
    $resellers = DB::table('companies as c')
        ->leftJoin('employees as e', 'e.company_id', '=', 'c.id')
        ->select('c.id', 'c.name', DB::raw('COUNT(e.id) as employees_count'))
        ->whereNotNull('c.reseller_id') // Only companies with reseller
        ->groupBy('c.id', 'c.name')
        ->orderBy('c.name', 'asc')
        ->get();

    return response()->json([
        'resellers' => $resellers
    ]);
}

// Get companies by specific reseller
public function getCompaniesByReseller($reseller_id)
{
    $companies = DB::table('companies as c')
        ->leftJoin('employees as e', 'e.company_id', '=', 'c.id')
        ->select('c.id', 'c.name', DB::raw('COUNT(e.id) as employees_count'))
        ->where('c.reseller_id', $reseller_id)
        ->groupBy('c.id', 'c.name')
        ->orderBy('c.name', 'asc')
        ->get();

    return response()->json([
        'companies' => $companies
    ]);
}
    // Get form data for editing a billing record
    public function getEditData($id)
    {
        $billing = Billing::with('company')->findOrFail($id);
        $formData = $this->getFormData(null);
        return array_merge(['billing' => $billing], $formData);
    }

    /**
     * Add payment to existing invoice
     */
    public function addPaymentToInvoice(Request $request, $invoiceId)
    {
        try {
            // Find the invoice
            $invoice = Invoice::findOrFail($invoiceId);
            
            // Validate payment data
            $validated = $request->validate([
                'paid_amount' => 'required|numeric|min:0.01',
                'payment_method' => 'required|string|in:cash,stripe,bank_transfer,check,card',
                'payment_date' => 'required|date',
                'transaction_id' => 'nullable|string',
                'notes' => 'nullable|string'
            ]);

            // Process the payment
            $paymentData = [
                'paid_amount' => $validated['paid_amount'],
                'payment_method' => $validated['payment_method'],
                'payment_date' => $validated['payment_date'],
                'transaction_id' => $validated['transaction_id'] ?? null,
                'notes' => $validated['notes'] ?? null
            ];

            $updatedInvoice = $this->processPayment($invoice, $paymentData, []);

            return response()->json([
                'success' => true,
                'message' => 'Payment added successfully',
                'invoice' => $updatedInvoice,
                'payment_details' => [
                    'amount_paid' => $validated['paid_amount'],
                    'total_paid' => $updatedInvoice->paid_amount,
                    'remaining_balance' => $this->calculateRemainingBalance($updatedInvoice),
                    'status' => $updatedInvoice->status
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
                'invoice_id' => $invoiceId
            ], 500);
        }
    }

/** ✅ Get invoice details with payment history */
public function getInvoiceWithPayments($invoiceId)
{
    try {
        $invoice = Invoice::with(['company', 'stripePayments'])->findOrFail($invoiceId);
        
        $taxAmount = $invoice->total_amount * ($invoice->tax_percentage / 100);
        $grandTotal = $invoice->total_amount + $taxAmount;
        $totalPaid = $invoice->calculateTotalPaid();
        
        return [
            'invoice' => $invoice,
            'calculations' => [
                'subtotal' => $invoice->total_amount,
                'tax_amount' => $taxAmount,
                'grand_total' => $grandTotal,
                'total_paid' => $totalPaid,
                'remaining_balance' => $grandTotal - $totalPaid,
                'invoice_status' => $invoice->status
            ],
            'payment_history' => $invoice->stripePayments ?? []
        ];
    } catch (\Exception $e) {
        Log::error("Failed to fetch invoice with payments: " . $e->getMessage());
        throw $e;
    }
}

    /** ✅ Create or update invoice based on billing data */
    private function createInvoice($data, $company)
    {
        $year = now()->year;
        $month = now()->month;
        $billingDate = str_pad($data['billing_date'], 2, '0', STR_PAD_LEFT);
        $billingMonth = str_pad($data['billing_month'], 2, '0', STR_PAD_LEFT);

        // Calculate created date based on billing frequency
        $createdDate = Carbon::createFromFormat('Y-m-d', "$year-$billingMonth-$billingDate");

        if ($data['billing_frequency'] === 'monthly') {
            $createdDate = Carbon::createFromFormat('Y-m-d', "$year-$month-$billingDate");
        }

        $dueDate = (clone $createdDate)->addDays((int) $data['billing_due_days']);

        // Calculate employee count using the helper method
        $employeeCount = 1;
        if ($data['billing_type'] === 'employee') {
            $employeeCount = $this->getEmployeeCount($data['company_id']);
         
           // Log::info("Creating invoice - Company ID: {$data['company_id']}, Employee Count: {$employeeCount}");
        }

        $baseCost = $data['cost'];
        $totalCost = ($data['billing_type'] === 'employee') 
            ? $baseCost * $employeeCount 
            : $baseCost;

        // Check for existing unpaid invoice for this company and month
        $existingInvoice = Invoice::where('company_id', $data['company_id'])
            ->whereMonth('created_date', $createdDate->month)
            ->whereYear('created_date', $createdDate->year)
            ->where('status', 'unpaid')
            ->first();

        if ($existingInvoice) {
            // Check if payment data is provided
            $paymentData = $data['payment'] ?? null;
            
            if ($paymentData) {
                // Process payment for existing invoice
                return $this->processPayment($existingInvoice, $paymentData, $data);
            } else {
                // Update existing unpaid invoice without payment
                $existingInvoice->update([
                    'due_date' => $dueDate->toDateString(),
                    'due_days' => (int) $data['billing_due_days'],
                    'total_amount' => $totalCost,
                    'tax_percentage' => $data['tax_percentage'] ?? 0,
                    'billing_frequency' => $data['billing_frequency'],
                    'billing_type' => $data['billing_type'],
                    'price_per_employee' => ($data['billing_type'] === 'employee') ? $baseCost : 0,
                    'number_of_employees' => ($data['billing_type'] === 'employee') ? $employeeCount : 0,
                    'invoice_notes' => $data['invoice_notes'],
                    'updated_at' => now(),
                ]);

                return $existingInvoice;
            }
        }

        // Check if payment data is provided for new invoice
        $paymentData = $data['payment'] ?? null;
        
        // Create new invoice
        $invoice = Invoice::create([
            'company_id' => $data['company_id'],
            'created_date' => $createdDate->toDateString(),
            'due_date' => $dueDate->toDateString(),
            'due_days' => (int) $data['billing_due_days'],
            'total_amount' => $totalCost,
            'email_sent_at' => now(),
            'tax_percentage' => $data['tax_percentage'] ?? 0,
            'billing_frequency' => $data['billing_frequency'],
            'billing_type' => $data['billing_type'],
            'price_per_employee' => ($data['billing_type'] === 'employee') ? $baseCost : 0,
            'number_of_employees' => ($data['billing_type'] === 'employee') ? $employeeCount : 0,
            'invoice_notes' => $data['invoice_notes'],
            'paid_amount' => 0.00,
            'payment_date' => null,
            'payment_method' => null,
            'status' => 'unpaid',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Process payment if provided for new invoice
        if ($paymentData) {
            return $this->processPayment($invoice, $paymentData, $data);
        }

        return $invoice;
    }

    /** ✅ Process payment for invoice */
    private function processPayment($invoice, $paymentData, $billingData)
    {
        try {
            Log::info("Processing payment for invoice ID: {$invoice->id}");

            $paidAmount = floatval($paymentData['paid_amount'] ?? 0);
            $paymentMethod = $paymentData['payment_method'] ?? 'cash';
            $paymentDate = $paymentData['payment_date'] ?? now()->toDateString();
            $transactionId = $paymentData['transaction_id'] ?? null;
            $notes = $paymentData['notes'] ?? null;

            // Validate payment amount
            if ($paidAmount <= 0) {
                throw new \Exception("Payment amount must be greater than 0");
            }

            // Calculate remaining amount
            $totalAmount = floatval($invoice->total_amount);
            $taxAmount = $totalAmount * (floatval($invoice->tax_percentage) / 100);
            $grandTotal = $totalAmount + $taxAmount;
            $previousPaid = floatval($invoice->paid_amount ?? 0);
            $newTotalPaid = $previousPaid + $paidAmount;

            // Update invoice with payment
            $updateData = [
                'paid_amount' => $newTotalPaid,
                'payment_date' => $paymentDate,
                'payment_method' => $paymentMethod,
                'updated_at' => now(),
            ];

            // Add transaction ID if provided
            if ($transactionId) {
                $updateData['transaction_id'] = $transactionId;
            }

            // Update status based on payment
            if ($newTotalPaid >= $grandTotal) {
                $updateData['status'] = 'paid';
            } elseif ($newTotalPaid > 0) {
                $updateData['status'] = 'partially_paid';
            } else {
                $updateData['status'] = 'unpaid';
            }

            $invoice->update($updateData);

            // Create payment record
            $this->createPaymentRecord($invoice, $paymentData, $billingData);

            Log::info("Payment processed successfully for invoice ID: {$invoice->id}");
            Log::info("Amount paid: {$paidAmount}, Total paid: {$newTotalPaid}, Status: {$updateData['status']}");

            return $invoice->fresh();

        } catch (\Exception $e) {
            Log::error("Failed to process payment for invoice ID: {$invoice->id}. Error: " . $e->getMessage());
            throw $e;
        }
    }
/** ✅ Create payment record in database */
private function createPaymentRecord($invoice, $paymentData, $billingData)
{
    try {
        Log::info("Creating payment record for invoice ID: {$invoice->id}");
        Log::info("Payment data:", $paymentData);

        $payment = [
            'invoice_id' => $invoice->id,
            'company_id' => $invoice->company_id,
            'amount' => floatval($paymentData['paid_amount'] ?? 0),
            'payment_method' => $paymentData['payment_method'] ?? 'cash',
            'payment_date' => $paymentData['payment_date'] ?? now()->toDateString(),
            'transaction_id' => $paymentData['transaction_id'] ?? null,
            'status' => 'completed',
            'notes' => $paymentData['notes'] ?? null,
            'created_at' => now(),
            'updated_at' => now(),
        ];

        Log::info("Final payment data to insert:", $payment);

        // Insert into stripe_payments table
        $stripePayment = \App\Models\StripePayment::create($payment);

        Log::info("Payment record created successfully. Payment ID: {$stripePayment->id}");
        Log::info("Payment record details:", $stripePayment->toArray());

    } catch (\Exception $e) {
        Log::error("Failed to create payment record for invoice ID: {$invoice->id}. Error: " . $e->getMessage());
        Log::error("Stack trace: " . $e->getTraceAsString());
    }
}

    /** ✅ Get employee count from employees table */
    private function getEmployeeCount($companyId)
    {
        try {
            $employeeCount = DB::table('employees')
                ->where('company_id', $companyId)
                ->where('is_active', 1)
                ->count();

           // Log::info("Employee count for company {$companyId}: {$employeeCount}");

            // Ensure at least 1 employee for billing calculation
            return $employeeCount > 0 ? $employeeCount : 1;

        } catch (\Exception $e) {
            Log::error("Failed to fetch employee count for company {$companyId}: " . $e->getMessage());
            return 1; // Default to 1 if unable to fetch
        }
    }

    /** ✅ Calculate remaining balance */
    private function calculateRemainingBalance($invoice)
    {
        $totalAmount = floatval($invoice->total_amount);
        $taxAmount = $totalAmount * (floatval($invoice->tax_percentage) / 100);
        $grandTotal = $totalAmount + $taxAmount;
        $paidAmount = floatval($invoice->paid_amount ?? 0);
        
        return max(0, $grandTotal - $paidAmount);
    }
    // Add this public method to your BillingService
public function SendInvoiceWithStripe($invoiceId)
{
    try {
        $invoice = Invoice::with('company')->findOrFail($invoiceId);
        
        // Generate Stripe payment link
        $stripeLink = $this->processStripeCheckout($invoice->id);
        
        Log::info("🔄 testSendInvoiceWithStripe - Generated Stripe Link:", [
            'stripe_link' => $stripeLink['checkout_url'] ?? null,
            'invoice_id' => $invoice->id
        ]);

        $data = [
            'billing_due_days' => $invoice->due_days,
            'invoice_notes' => $invoice->invoice_notes,
            'stripe_payment_link' => $stripeLink['checkout_url'] ?? null
        ];

        // Call the private method directly
        $this->sendInvoiceMail($invoice, $invoice->company, $data);

        return [
            'success' => true,
            'message' => 'Invoice email sent successfully with Stripe link',
            'stripe_link' => $stripeLink['checkout_url'] ?? null
        ];

    } catch (\Exception $e) {
        Log::error("testSendInvoiceWithStripe Error: " . $e->getMessage());
        throw $e;
    }
}
private function sendInvoiceMail($invoice, $company, $data)
{
    try {
        // ✅ DEBUG: Check what data is actually received
        Log::info("📥 sendInvoiceMail RECEIVED data:", [
            'received_stripe_payment_link' => $data['stripe_payment_link'] ?? 'NOT SET',
            'all_data_keys' => array_keys($data),
            'invoice_id' => $invoice->id
        ]);

        $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
        $totalAmount = round($invoice->total_amount + $taxAmount, 2);
        $paidAmount = $invoice->paid_amount ?? 0.00;
        $amountDue = $totalAmount - $paidAmount;
        
        // ✅ Get the Stripe payment link from data - FIXED LOGIC
        $stripePaymentLink = $data['stripe_payment_link'] ?? null;
        
        // ✅ If stripe_payment_link is not in data, generate it
        if (!$stripePaymentLink) {
            Log::info("🔄 Generating Stripe payment link for invoice ID: {$invoice->id}");
            try {
                $stripeResult = $this->processStripeCheckout($invoice->id);
                $stripePaymentLink = $stripeResult['checkout_url'] ?? null;
                Log::info("🔄 Generated Stripe Link:", [
                    'stripe_link' => $stripePaymentLink,
                    'invoice_id' => $invoice->id
                ]);
            } catch (\Exception $e) {
                Log::error("❌ Failed to generate Stripe link: " . $e->getMessage());
                $stripePaymentLink = null;
            }
        }

        Log::info("💰 Stripe Payment Link in sendInvoiceMail:", [
            'stripe_payment_link' => $stripePaymentLink,
            'invoice_id' => $invoice->id
        ]);

        $invoiceMailData = [
            'id' => $invoice->id,
            'c_name' => $company->name ?? '',
            'due_date' => $invoice->due_date ?? now()->addDays($data['billing_due_days'])->toDateString(),
            'created_date' => $invoice->created_date ?? now()->toDateString(),
            'billing_type' => $invoice->billing_type,
            'billing_frequency' => $invoice->billing_frequency,
            'total_amount' => $invoice->total_amount,
            'paid_amount' => $paidAmount,
            'invoice_notes' => $data['invoice_notes'] ?? '',
            'tax_percentage' => $invoice->tax_percentage,
            'stripe_payment_link' => $stripePaymentLink, // ✅ This is crucial
            'status' => $invoice->status,
        ];

        Log::info("📧 Final email data being sent:", [
            'stripe_payment_link_in_mail_data' => $invoiceMailData['stripe_payment_link'],
            'invoice_id' => $invoice->id
        ]);

        // Create and send email
        $invoiceMail = new InvoiceMail(
            $invoiceMailData,           // $invoice parameter
            '',                         // $addressLine parameter  
            $amountDue,                 // $amountDue parameter
            $taxAmount,                 // $taxAmount parameter
            $totalAmount,               // $totalAmount parameter
            $paidAmount,                // $paidAmount parameter
            'Arches CRM Invoice'        // $subjectLine parameter
        );


         $company_email = $company->email;
        $bccEmail = explode(',', env('INVOICE_BCC_EMAIL')); // supports multiple

        Mail::to($company_email)
            ->bcc($bccEmail)
            ->send($invoiceMail);



     //   Log::info("✅ Invoice email sent for invoice ID: {$invoice->id}");
       // Log::info("💳 Stripe payment link in email: " . ($stripePaymentLink ? '✅ INCLUDED' : '❌ NOT INCLUDED'));

    } catch (\Exception $e) {
        Log::error("❌ Failed to send invoice email for invoice ID: {$invoice->id}. Error: " . $e->getMessage());
        throw $e;
    }
}

    /** ✅ Process Stripe checkout */
    public function processStripeCheckout($invoiceId)
    {
        try {
            $invoice = Invoice::with('company')->findOrFail($invoiceId);

            if ($invoice->status === 'paid') {
                throw new \Exception('Invoice already paid.');
            }

            $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
            $totalAmount = round($invoice->total_amount + $taxAmount, 2);
            $paidAmount = $invoice->paid_amount ?? 0.00;
            $amountDue = $totalAmount - $paidAmount;
            
            if ($amountDue <= 0) {
                throw new \Exception('No amount due for this invoice.');
            }

            $amountInCents = (int) round($amountDue * 100);

            // Set Stripe API key
            \Stripe\Stripe::setApiKey(config('services.stripe.secret'));

            $payload = [
                'payment_method_types' => ['card'],
                'line_items' => [[
                    'price_data' => [
                        'currency' => 'usd',
                        'product_data' => [
                            'name' => 'Invoice #' . $invoice->id . ' - ' . ($invoice->company->name ?? 'Company'),
                            'description' => 'Payment for invoice dated ' . $invoice->created_date,
                        ],
                        'unit_amount' => $amountInCents,
                    ],
                    'quantity' => 1,
                ]],
                'mode' => 'payment',
                //'success_url' => config('app.frontend_url') . '/payment-success?session_id={CHECKOUT_SESSION_ID}',
                'success_url' => url('/api/v1/billings/payment/success') . '?session_id={CHECKOUT_SESSION_ID}',


                'cancel_url' => config('app.frontend_url') . '/payment/cancel?session_id={CHECKOUT_SESSION_ID}',
                'metadata' => [
                    'invoice_id' => $invoice->id,
                    'company_id' => $invoice->company_id,
                ],
                'customer_email' => $invoice->company->email ?? 'meghavarshini@skadits.com',
            ];

            $session = \Stripe\Checkout\Session::create($payload);

            StripeLog::create([
                    'invoice_id' => $invoice->id,
                    'stripe_session_id' => $session->id,
                    'status' => 'unpaid', // Initial status
                    'request_payload' => $payload,
                    'response_payload' => $session->toArray(),
                ]);



            Log::info("✅ Stripe checkout session created for invoice ID: {$invoice->id}");
            Log::info("🔗 Session ID: {$session->id}");
            Log::info("💰 Amount Due: {$amountDue} USD");

            return ['checkout_url' => $session->url];

        } catch (\Exception $e) {
            Log::error("❌ Failed to create Stripe checkout for invoice ID: {$invoiceId}. Error: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Generate invoices for billings that are due on the given run date.
     */
    public function generateScheduledInvoices(?Carbon $runDate = null): array
    {
        $runDate = $runDate ? $runDate->copy()->startOfDay() : now()->startOfDay();

        $summary = [
            'generated' => 0,
            'skipped' => 0,
            'errors' => [],
        ];

        $billings = Billing::with('company')
            ->where(function ($query) {
                $query->whereNull('stop_generating_invoice')
                    ->orWhere('stop_generating_invoice', 0);
            })
            ->get();

        foreach ($billings as $billing) {
            try {
                if (!$billing->company) {
                    $summary['skipped']++;
                    Log::warning("Skipping billing ID {$billing->id} - missing company relationship");
                    continue;
                }

                if (!$this->shouldGenerateInvoice($billing, $runDate)) {
                    $summary['skipped']++;
                    continue;
                }

                $scheduleDate = $this->resolveScheduleDate($billing, $runDate);

                if ($this->invoiceExistsForPeriod($billing, $scheduleDate)) {
                    $summary['skipped']++;
                    Log::info("Invoice already exists for billing ID {$billing->id} on {$scheduleDate->toDateString()}");
                    continue;
                }

                $result = $this->createScheduledInvoice($billing, $scheduleDate);

                if ($result) {
                    $summary['generated']++;
                } else {
                    $summary['skipped']++;
                }
            } catch (\Throwable $e) {
                Log::error("Failed to generate scheduled invoice for billing ID {$billing->id}: " . $e->getMessage(), [
                    'billing_id' => $billing->id,
                    'company_id' => $billing->company_id,
                    'trace' => $e->getTraceAsString(),
                ]);

                $summary['errors'][] = [
                    'billing_id' => $billing->id,
                    'company_id' => $billing->company_id,
                    'message' => $e->getMessage(),
                ];
            }
        }

        return $summary;
    }

    private function createScheduledInvoice(Billing $billing, Carbon $scheduleDate): ?array
    {
        return DB::transaction(function () use ($billing, $scheduleDate) {
            $dueDays = (int) ($billing->billing_due_days ?? 0);
            $dueDate = $scheduleDate->copy()->addDays($dueDays);

            $employeeCount = 1;
            if ($billing->billing_type === 'employee') {
                $employeeCount = $this->getEmployeeCount($billing->company_id);
            }

            $baseCost = floatval($billing->cost ?? 0);
            $totalAmount = $billing->billing_type === 'employee'
                ? $baseCost * $employeeCount
                : $baseCost;

            $invoice = Invoice::create([
                'company_id' => $billing->company_id,
                'created_date' => $scheduleDate->toDateString(),
                'due_date' => $dueDate->toDateString(),
                'due_days' => $dueDays,
                'total_amount' => $totalAmount,
                'email_sent_at' => now(),
                'tax_percentage' => $billing->tax_percentage ?? 0,
                'billing_frequency' => $billing->billing_frequency,
                'billing_type' => $billing->billing_type,
                'price_per_employee' => $billing->billing_type === 'employee' ? $baseCost : 0,
                'number_of_employees' => $billing->billing_type === 'employee' ? $employeeCount : 0,
                'invoice_notes' => $billing->invoice_notes,
                'paid_amount' => 0.00,
                'payment_date' => null,
                'payment_method' => null,
                'status' => 'unpaid',
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $stripeLink = null;
            try {
                $stripeResult = $this->processStripeCheckout($invoice->id);
                $stripeLink = $stripeResult['checkout_url'] ?? null;
            } catch (\Exception $e) {
                Log::error("Failed to generate Stripe link for invoice ID {$invoice->id}: " . $e->getMessage());
            }

            try {
                $this->sendInvoiceMail($invoice, $billing->company, [
                    'billing_due_days' => $billing->billing_due_days,
                    'invoice_notes' => $billing->invoice_notes,
                    'stripe_payment_link' => $stripeLink,
                ]);
            } catch (\Exception $mailException) {
                Log::error("Failed to send invoice email for invoice ID {$invoice->id}: " . $mailException->getMessage());
            }

            return [
                'invoice' => $invoice,
                'stripe_payment_link' => $stripeLink,
            ];
        });
    }

    private function shouldGenerateInvoice(Billing $billing, Carbon $runDate): bool
    {
        $frequency = strtolower($billing->billing_frequency ?? '');
        $billingMonth = (int) ($billing->billing_month ?: 1);

        return match ($frequency) {
            'monthly' => $this->matchesBillingDay($billing, $runDate->month, $runDate),
            'quarterly' => $this->shouldGenerateQuarterly($billing, $runDate, $billingMonth),
            'yearly' => $this->shouldGenerateYearly($billing, $runDate, $billingMonth),
            default => false,
        };
    }

    private function shouldGenerateQuarterly(Billing $billing, Carbon $runDate, int $billingMonth): bool
    {
        $months = $this->getQuarterlyMonths($billingMonth);
        if (!in_array($runDate->month, $months, true)) {
            return false;
        }

        return $this->matchesBillingDay($billing, $runDate->month, $runDate);
    }

    private function shouldGenerateYearly(Billing $billing, Carbon $runDate, int $billingMonth): bool
    {
        if ($runDate->month !== $billingMonth) {
            return false;
        }

        return $this->matchesBillingDay($billing, $billingMonth, $runDate);
    }

    private function matchesBillingDay(Billing $billing, int $month, Carbon $runDate): bool
    {
        $daysInMonth = Carbon::create($runDate->year, $month, 1)->endOfMonth()->day;
        $targetDay = min((int) ($billing->billing_date ?: 1), $daysInMonth);

        return $runDate->day === $targetDay;
    }

    private function getQuarterlyMonths(int $startMonth): array
    {
        $startMonth = $startMonth >= 1 && $startMonth <= 12 ? $startMonth : 1;

        return [
            $startMonth,
            (($startMonth + 2) % 12) + 1,
            (($startMonth + 5) % 12) + 1,
            (($startMonth + 8) % 12) + 1,
        ];
    }

    private function resolveScheduleDate(Billing $billing, Carbon $runDate): Carbon
    {
        $daysInMonth = Carbon::create($runDate->year, $runDate->month, 1)->endOfMonth()->day;
        $day = min((int) ($billing->billing_date ?: 1), $daysInMonth);

        return Carbon::create($runDate->year, $runDate->month, $day)->startOfDay();
    }

    private function invoiceExistsForPeriod(Billing $billing, Carbon $scheduleDate): bool
    {
        return Invoice::where('company_id', $billing->company_id)
            ->whereYear('created_date', $scheduleDate->year)
            ->whereMonth('created_date', $scheduleDate->month)
            ->exists();
    }

    public function PaymentUpdate(Request $request)
    {
        $validated = $request->validate([
            'invoice_id' => 'required',
            'company_id' => 'required|exists:companies,id',
            'amount' => 'required|numeric|min:0',
            'payment_method' => 'nullable|string',
            'payment_date' => 'nullable|date',
            'transaction_id' => 'nullable|string',
            'status' => 'required|string',
            'stripe_session_id' => 'nullable|string',
            'notes' => 'nullable|string',
        ]);

        $invoice = Invoice::findOrFail($validated['invoice_id']);
        $invoice->payment_date = $validated['payment_date'];
        $invoice->payment_method = $validated['payment_method'];
      $invoice->paid_amount += $validated['amount'];
    if ($invoice->paid_amount >= $invoice->total_amount) {
        $invoice->status = 'paid';
    } else {
         $invoice->status = $validated['status'];
    }
    $invoice->save();

        $payment = \App\Models\StripePayment::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Payment recorded successfully',
            'payment' => $payment,
        ], 201);
    }
}

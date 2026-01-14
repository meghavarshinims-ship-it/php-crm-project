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
use App\Helpers\DynamicTranslator;
use Illuminate\Http\Request;
use App\Http\Resources\BillingResource;


class BillingService
{
    // Fetch and list the billing entries with associated companies
public function listBillings(Request $request)
{
    $lang = $request->input('lang', 'en'); // Add this line
    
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

    // Transform output
    $billings->getCollection()->transform(function ($billing) use ($lang) { // Pass $lang here

        $originalBillingDay = $billing->billing_date; // raw billing_date (day)
        $formattedBillingDate = null;

        // CASE 1 (UPDATED): billing_month + billing_date exists → correct next occurrence logic
       if ($billing->billing_month && $originalBillingDay) {

    $currentDate = Carbon::now()->startOfDay();

    // Build proposed date for current year
    try {
        $proposedDate = Carbon::createFromDate($currentDate->year, (int)$billing->billing_month, (int)$originalBillingDay)->startOfDay();
    } catch (\Exception $e) {
        // invalid day/month combination (e.g., Feb 30). fallback to created_at later.
        $proposedDate = null;
    }

    if ($proposedDate) {
        // If selected billing day == today → keep today
        if ($proposedDate->isSameDay($currentDate)) {
            $formattedBillingDate = $currentDate->format('m/d/Y');
        }
        // If proposed date already passed → move to next year
        elseif ($proposedDate->isPast()) {
            $formattedBillingDate = $proposedDate->addYear()->format('m/d/Y');
        }
        // Future date this year
        else {
            $formattedBillingDate = $proposedDate->format('m/d/Y');
        }
    }
}


        // CASE 2: billing_month is null → use current month
        if (!$formattedBillingDate && $originalBillingDay) {
            $formattedBillingDate =
                now()->format('m') . '/' .
                str_pad($originalBillingDay, 2, '0', STR_PAD_LEFT) . '/' .
                now()->format('Y');
        }

        // CASE 3: No billing_day → fallback to created_at
        if (!$formattedBillingDate) {
            $formattedBillingDate = $billing->created_at
                ? $billing->created_at->format('m/d/Y')
                : null;
        }

        // Instead of returning array directly, prepare data for resource
        $billing->formatted_billing_date = $formattedBillingDate;
        $billing->formatted_cost = $billing->cost ? '$' . number_format((float)$billing->cost, 2) : '$0.00';
        $billing->company_email = $billing->company->email ?? '';
        
        // Store language for resource
        $billing->lang = $lang;
        
        return $billing;
    });

    // Create custom request with language parameter
    $customRequest = new \Illuminate\Http\Request();
    $customRequest->merge(['lang' => $lang]);
    
    // Transform data using resource
    $transformedData = BillingResource::collection($billings->getCollection())
        ->toArray($customRequest);
    
    // Replace the collection with transformed data
    $billings->setCollection(collect($transformedData));

    return $billings;
}


    /**
     * Find an active billing record for a given company.
     *
     * @param int $companyId
     * @param int|null $excludeBillingId
     */
    public function getActiveBillingForCompany(int $companyId, ?int $excludeBillingId = null): ?Billing
    {
        return Billing::query()
            ->when($excludeBillingId, fn($query) => $query->where('id', '!=', $excludeBillingId))
            ->where('company_id', $companyId)
            ->where(function ($query) {
                $query->whereNull('deleted_id')
                    ->orWhere('deleted_id', 0);
            })
            ->first();
    }

public function createBilling(Request $request)
{
    return DB::transaction(function () use ($request) {
        try {
            $data = $request->validated();

            if ($existing = $this->getActiveBillingForCompany((int) $data['company_id'])) {
                return [
                    'duplicate' => true,
                    'message' => 'Billing record already exists for the selected company.',
                    'billing_id' => $existing->id,
                ];
            }

            Log::info('Billing creation data:', $data);

            $selectedId = $data['company_id'];
            $actualCompanyId = null;
            $company = null;
            $isReseller = false;

            $reseller = \App\Models\Reseller::find($selectedId);
            if ($reseller) {
                // It's a reseller - get the first company under this reseller
                $company = Company::where('reseller_id', $selectedId)->first();
                if (!$company) {
                    throw new \Exception("No companies found under this reseller. Please create a company first.");
                }
                $actualCompanyId = $company->id;
                $isReseller = true;
                Log::info("Reseller selected, using company ID: {$actualCompanyId} for invoice");
            } else {
                // It's a regular company
                $company = Company::find($selectedId);
                if (!$company) {
                    throw new \Exception("Company not found");
                }
                $actualCompanyId = $selectedId;
                Log::info("Company selected, using company ID: {$actualCompanyId} for invoice");
            }

            // If billing_month is explicitly provided use it, otherwise keep NULL (no default to 1).
            $billingMonth = ($data['billing_frequency'] ?? '') === 'monthly'
                ? null
                : ($data['billing_month'] ?? null);


            // ✅ Simple billing users calculation
            $billingUsers = $company->reseller_id 
                ? Company::where('reseller_id', $company->reseller_id)->count()
                : $this->getEmployeeCount($actualCompanyId);

            // Prepare billing data - use ACTUAL company ID
            $billingData = [
                'company_id' => $actualCompanyId, // ✅ Store actual company ID
                'billing_frequency' => $data['billing_frequency'] ?? null,
                'billing_type' => $data['billing_type'] ?? null,
                'cost' => $data['cost'] ?? 0.00,
                'billing_month' => $billingMonth,
                'billing_date' => $data['billing_date'] ?? 1,
                'billing_due_days' => $data['billing_due_days'] ?? 1,
                'tax_percentage' => $data['tax_percentage'] ?? 0.00,
                'invoice_notes' => $data['invoice_notes'] ?? null,
                'billing_users' => $billingUsers,
                'dcshrm_share' => 0,
                'partner_share' => 0,
                'stop_generating_invoice' => 0,
                'deleted_id' => 0,
                'total' => $data['total'],
            ];

            // ✅ Store reseller_id separately if needed
            if ($isReseller) {
                $billingData['reseller_id'] = $selectedId;
            }

            Log::info('Final billing data for creation:', $billingData);

            $billing = Billing::create($billingData);

            Log::info('Billing created successfully:', ['id' => $billing->id]);

         // ✅ Pass the ACTUAL company ID AND billing_id to createInvoice
            $invoiceData = $data;
            $invoiceData['company_id'] = $actualCompanyId; // Override with actual company ID

            // Create invoice for new billing with the billing_id
            $invoice = $this->createInvoice($invoiceData, $company, $billing->id);

            // ✅ Generate Stripe payment link BEFORE sending email
            $stripeLink = null;
            try {
                $stripeResult = $this->processStripeCheckout($invoice->id);
                $stripeLink = $stripeResult['checkout_url'] ?? null;
                Log::info("🔄 Stripe link generated for new invoice:", [
                    'stripe_link' => $stripeLink,
                    'invoice_id' => $invoice->id,
                    'actual_company_id' => $actualCompanyId,
                    'is_reseller' => $isReseller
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
                'billing_users' => $billingUsers,
                'selected_id_type' => $isReseller ? 'reseller' : 'company',
                'actual_company_id' => $actualCompanyId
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
        $originalBillingMonth = $billing->billing_month;
        $originalBillingDate = $billing->billing_date;
        $originalBillingDueDays = $billing->billing_due_days;

        $data = $request->validated();

        // Recalculate total based on cost and tax percentage
        $cost = floatval($data['cost'] ?? 0.00);
        $taxPercentage = floatval($data['tax_percentage'] ?? 0.00);
        $taxAmount = $cost * ($taxPercentage / 100);
        $total = $cost + $taxAmount;

        // Update billing data
        $updateData = [
            'company_id' => $data['company_id'],
            'billing_frequency' => $data['billing_frequency'] ?? null,
            'billing_type' => $data['billing_type'] ?? null,
            'cost' => $cost,
            'billing_month' => $data['billing_month'] ?? null,
            'billing_date' => $data['billing_date'] ?? 1,
            'billing_due_days' => $data['billing_due_days'] ?? 1,
            'tax_percentage' => $taxPercentage,
            'invoice_notes' => $data['invoice_notes'] ?? null,
            'total' => $total,
        ];

        $billing->update($updateData);

        $invoice = null;
        $invoiceUpdated = false;

        // Check if we need to update existing invoice or create new one
        $needsNewInvoice = (
            $originalCost != $data['cost'] ||
            $originalTax != ($data['tax_percentage'] ?? 0) ||
            $originalBillingType !== $data['billing_type'] ||
            $originalBillingFrequency !== $data['billing_frequency']
        );

        // Check if we just need to update dates on existing invoice
        $needsDateUpdate = (
            $originalBillingMonth != ($data['billing_month'] ?? null) ||
            $originalBillingDate != ($data['billing_date'] ?? 1) ||
            $originalBillingDueDays != ($data['billing_due_days'] ?? 1)
        );

        // Find the latest invoice for this billing record
        $latestInvoice = Invoice::where('billing_id', $billing->id)
            ->orderBy('id', 'desc')
            ->first();

        // If dates changed and invoice exists, update the invoice dates
        if ($needsDateUpdate && $latestInvoice) {
            // Calculate new dates based on updated billing information
            $currentYear = date('Y');
            $billingMonth = $data['billing_month'] ?? date('m');
            $billingDate = $data['billing_date'] ?? 1;
            
            // Create new created_date (invoice date)
            $createdDate = date('Y-m-d', strtotime("{$currentYear}-{$billingMonth}-{$billingDate}"));
            
            // Calculate due date based on billing_due_days
            $billingDueDays = $data['billing_due_days'] ?? 1;
            $dueDate = date('Y-m-d', strtotime("{$createdDate} +{$billingDueDays} days"));
            
            // Update the invoice dates
            $latestInvoice->update([
                'created_date' => $createdDate,
                'due_date' => $dueDate,
                // Also update other fields that might have changed
                'invoice_notes' => $data['invoice_notes'] ?? $latestInvoice->invoice_notes,
            ]);
            
            $invoiceUpdated = true;
            Log::info("Invoice dates updated for billing ID {$billing->id}", [
                'invoice_id' => $latestInvoice->id,
                'created_date' => $createdDate,
                'due_date' => $dueDate,
                'billing_month' => $billingMonth,
                'billing_date' => $billingDate,
                'billing_due_days' => $billingDueDays
            ]);
        }

        // If critical fields changed, create a new invoice
        if ($needsNewInvoice) {
            $company = Company::find($data['company_id']);
            if ($company) {
                $invoice = $this->createInvoice($data, $company, $billing->id);
                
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
            'invoice_updated' => $invoiceUpdated || !is_null($invoice),
            'new_invoice_created' => !is_null($invoice),
            'existing_invoice_updated' => $invoiceUpdated,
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

    // Generate dates for each month considering leap years
    $monthDates = [];
    $currentYear = date('Y');
    
    foreach ($months as $month) {
        $monthValue = $month['value'];
        $daysInMonth = 31;
        
        if ($monthValue === 2) { // February
            // Check if leap year
            $isLeapYear = ($currentYear % 4 === 0 && $currentYear % 100 !== 0) || ($currentYear % 400 === 0);
            $daysInMonth = $isLeapYear ? 29 : 28;
        } elseif (in_array($monthValue, [4, 6, 9, 11])) { // April, June, September, November
            $daysInMonth = 30;
        }
        
        $monthDates[$monthValue] = $daysInMonth;
    }

    return [
        'companies' => $companies,
        'billing_frequency_options' => $billingFrequencyOptions,
        'billing_type_options' => $billingTypeOptions,
        'months' => $months,
        'month_dates' => $monthDates, // Send month dates to frontend
    ];
}
    

public function getCompanies()
{
  $companies = DB::table('companies as c')
    ->leftJoin('employees as e', function($join) {
        $join->on('e.company_id', '=', 'c.id')
             ->whereNull('e.deleted_at');
    })
    ->select('c.id', 'c.name', 'c.is_reseller', 'c.reseller_id', DB::raw('COUNT(e.id) as number_of_count'))
    ->whereNull('c.deleted_at')
    ->groupBy('c.id', 'c.name', 'c.is_reseller', 'c.reseller_id')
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
            'resellers.name',
            'companies.id',
            DB::raw('(SELECT COUNT(*) FROM employees 
                      INNER JOIN companies AS comp ON employees.company_id = comp.id 
                      WHERE comp.reseller_id = resellers.id 
                      AND comp.is_reseller = 1
                      AND comp.deleted_at IS NULL 
                      AND employees.deleted_at IS NULL) as number_of_count')
        )
        ->join('companies', 'companies.reseller_id', '=', 'resellers.id')
        ->where('companies.is_reseller', 1)
        ->whereNull('resellers.deleted_at')
        ->whereNull('companies.deleted_at')
        ->orderBy('resellers.name', 'asc')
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

private function createInvoice($data, $company, $billingId = null)
{
    $billingDate = str_pad($data['billing_date'], 2, '0', STR_PAD_LEFT);
    $billingMonth = str_pad($data['billing_month'], 2, '0', STR_PAD_LEFT);
    
    // ✅ DEBUG: Log the input values
    Log::info("📅 Invoice Date Creation Debug:", [
        'billing_month_input' => $data['billing_month'],
        'billing_date_input' => $data['billing_date'],
        'billing_month_padded' => $billingMonth,
        'billing_date_padded' => $billingDate,
        'billing_frequency' => $data['billing_frequency'] ?? 'N/A'
    ]);
    
    // ✅ Determine the year based on billing month
    $currentYear = now()->year;
    $currentMonth = now()->month;
    
    // If billing month is less than current month, use next year
    $year = ((int)$billingMonth < $currentMonth) ? $currentYear + 1 : $currentYear;

    // Calculate created date based on billing frequency
    if ($data['billing_frequency'] === 'monthly') {
        // For monthly, use current year and billing date with current month
        $createdDate = Carbon::createFromFormat('Y-m-d', "$currentYear-$currentMonth-$billingDate");
        
        Log::info("📅 Monthly Billing Date Calculation:", [
            'formula' => "$currentYear-$currentMonth-$billingDate",
            'result' => $createdDate->toDateString()
        ]);
    } else {
        // For other frequencies, use the calculated year and billing month/date
        $createdDate = Carbon::createFromFormat('Y-m-d', "$year-$billingMonth-$billingDate");
        
        Log::info("📅 Non-Monthly Billing Date Calculation:", [
            'formula' => "$year-$billingMonth-$billingDate",
            'result' => $createdDate->toDateString(),
            'billing_frequency' => $data['billing_frequency'] ?? 'N/A'
        ]);
    }

    // ✅ Validate the created date (ensure it's valid)
    if (!$createdDate || !$createdDate->isValid()) {
        Log::warning("❌ Invalid date created, falling back to current date");
        $createdDate = now();
    }

    // ✅ Get billing record to calculate due date properly
    $billingDays = $data['billing_days'] ?? 0;
    $dueDays = $data['billing_due_days'] ?? 0;

    // If billing_id is provided, fetch the billing record
    if ($billingId) {
        $billingRecord = Billing::find($billingId);
        if ($billingRecord) {
            $billingDays = $billingRecord->billing_days ?? $billingDays;
            $dueDays = $billingRecord->due_days ?? $dueDays;
        }
    }

    // ✅ Calculate due date: created_date + billing_days + due_days
    $dueDate = (clone $createdDate)
        ->addDays((int) $billingDays)
        ->addDays((int) $dueDays);

    // ✅ Use the company object's ID instead of data['company_id']
    $employeeCount = 1;
    if ($data['billing_type'] === 'employee') {
        $employeeCount = $this->getEmployeeCount($company->id);
    }

    $baseCost = $data['cost'];
    $totalCost = ($data['billing_type'] === 'employee') 
        ? $baseCost * $employeeCount 
        : $baseCost;

    // ✅ Check for existing invoice using ACTUAL company ID
    $existingInvoice = Invoice::where('company_id', $company->id)
        ->whereMonth('created_date', $createdDate->month)
        ->whereYear('created_date', $createdDate->year)
        ->where('status', 'unpaid')
        ->first();

    $invoiceData = [
        'company_id' => $company->id,
        'billing_id' => $billingId,
        'created_date' => $createdDate->toDateString(),
        'due_date' => $dueDate->toDateString(),
        'due_days' => (int) $dueDays,
        'billing_days' => (int) $billingDays,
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
        'updated_at' => now(),
        'created_at' => now(),
    ];

    // ✅ DEBUG: Log final invoice data
    Log::info("📦 Final Invoice Data:", [
        'created_date_final' => $invoiceData['created_date'],
        'due_date_final' => $invoiceData['due_date'],
        'company_id' => $company->id,
        'billing_id' => $billingId
    ]);

    if ($existingInvoice) {
        // Check if payment data is provided
        $paymentData = $data['payment'] ?? null;
        
        if ($paymentData) {
            // Process payment for existing invoice
            return $this->processPayment($existingInvoice, $paymentData, $data);
        } else {
            // Update existing unpaid invoice without payment
            $existingInvoice->update($invoiceData);
            return $existingInvoice;
        }
    }

    // Check if payment data is provided for new invoice
    $paymentData = $data['payment'] ?? null;
    
    // ✅ Create new invoice
    $invoice = Invoice::create($invoiceData);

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
     * Process Stripe checkout using company's connected Stripe account
     * This is for companies with their own Stripe Connect accounts
     */
    public function processStripeCheckoutWithConnect($invoiceId)
    {
        try {
            $invoice = Invoice::with('company')->findOrFail($invoiceId);

            if ($invoice->status === 'paid') {
                throw new \Exception('Invoice already paid.');
            }

            // Get company's Stripe account
            $company = $invoice->company;
            if (!$company->stripe_connected || !$company->stripe_account_id) {
                throw new \Exception('Company Stripe account not connected. Please connect your Stripe account first.');
            }

            $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
            $totalAmount = round($invoice->total_amount + $taxAmount, 2);
            $paidAmount = $invoice->paid_amount ?? 0.00;
            $amountDue = $totalAmount - $paidAmount;
            
            if ($amountDue <= 0) {
                throw new \Exception('No amount due for this invoice.');
            }

            $amountInCents = (int) round($amountDue * 100);

            // Set Stripe API key (platform key)
            \Stripe\Stripe::setApiKey(config('services.stripe.secret'));

            $payload = [
                'payment_method_types' => ['card'],
                'line_items' => [[
                    'price_data' => [
                        'currency' => 'usd',
                        'product_data' => [
                            'name' => 'Invoice #' . $invoice->id . ' - ' . ($company->name ?? 'Company'),
                            'description' => 'Payment for invoice dated ' . $invoice->created_date,
                        ],
                        'unit_amount' => $amountInCents,
                    ],
                    'quantity' => 1,
                ]],
                'mode' => 'payment',
                'success_url' => url('/api/v1/billings/payment/success') . '?session_id={CHECKOUT_SESSION_ID}',
                'cancel_url' => config('app.frontend_url') . '/payment/cancel?session_id={CHECKOUT_SESSION_ID}',
                'metadata' => [
                    'invoice_id' => $invoice->id,
                    'company_id' => $company->id,
                ],
                'customer_email' => $company->email ?? null,
            ];

            // Create checkout session on the connected account
            // This is the key difference - using stripe_account parameter
            $session = \Stripe\Checkout\Session::create($payload, [
                'stripe_account' => $company->stripe_account_id
            ]);

            StripeLog::create([
                'invoice_id' => $invoice->id,
                'stripe_session_id' => $session->id,
                'status' => 'unpaid', // Initial status
                'request_payload' => $payload,
                'response_payload' => $session->toArray(),
            ]);

            Log::info("✅ Stripe Connect checkout session created for invoice ID: {$invoice->id}");
            Log::info("🔗 Session ID: {$session->id}");
            Log::info("💰 Amount Due: {$amountDue} USD");
            Log::info("🏢 Stripe Account: {$company->stripe_account_id}");

            return ['checkout_url' => $session->url];

        } catch (\Exception $e) {
            Log::error("❌ Failed to create Stripe Connect checkout for invoice ID: {$invoiceId}. Error: " . $e->getMessage());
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

/**
 * Get invoice details for display
 */
public function fetchInvoiceDetails(Request $request)
{
    try {
        // Get company_id from the request (frontend should send it as a parameter)
        $companyId = $request->input('company_id');
        $lang = $request->get('lang', 'en');
        if (!$companyId) {
            return [
                'success' => false,
                'message' => DynamicTranslator::auto_translate(
                    'Company ID is required. Please provide company_id parameter.',
                    $lang
                )
            ];
        }
        // Get the latest invoice for THIS COMPANY only
        $invoice = Invoice::with(['company', 'stripePayments' => function($query) {
            $query->orderBy('payment_date', 'desc');
        }])
        ->where('company_id', $companyId)
        ->orderBy('id', 'desc')
        ->first(); // Use first() instead of firstOrFail()
        // Find the latest payment across ALL invoices for this company
        $latestCompanyPayment = \App\Models\StripePayment::whereHas('invoice', function($query) use ($companyId) {
            $query->where('company_id', $companyId);
        })
        ->whereIn('status', ['succeeded', 'paid', 'completed', 'success'])
        ->orderBy('payment_date', 'desc')
        ->first();
        // Calculate TOTAL PAID across ALL invoices for this company
        $totalPaidAllInvoices = \App\Models\StripePayment::whereHas('invoice', function($query) use ($companyId) {
            $query->where('company_id', $companyId);
        })
        ->whereIn('status', ['succeeded', 'paid', 'completed', 'success'])
        ->sum('amount');
        // Get total count of invoices for this company
        $totalInvoicesCount = Invoice::where('company_id', $companyId)->count();
        // Get count of paid invoices
        $paidInvoicesCount = Invoice::where('company_id', $companyId)
            ->where('status', 'paid')
            ->count();
        // If no invoice found, return empty/default data
        if (!$invoice) {
            $responseData = [
                'success' => true,
                'data' => [
                    'invoice_id' => 0,
                    'invoice_number' => DynamicTranslator::auto_translate('N/A', $lang),
                    'company_id' => (int)$companyId,
                    'company_name' => DynamicTranslator::auto_translate('N/A', $lang),
                    'company_email' => null,
                    'company_phone' => null,
                    'company_address' => null,
                    'created_date' => DynamicTranslator::auto_translate('N/A', $lang),
                    'due_date' => DynamicTranslator::auto_translate('N/A', $lang),
                    'billing_type' => DynamicTranslator::auto_translate('N/A', $lang),
                    'billing_frequency' => DynamicTranslator::auto_translate('N/A', $lang),
                    'subtotal' => 0,
                    'tax_percentage' => 0,
                    'tax_amount' => 0,
                    'grand_total' => 0,
                    'total_paid' => 0,
                    'amount_due' => 0,
                    'invoice_notes' => null,
                    'status' => 'unpaid',
                    'last_payment' => null,
                 
                    'payment_status' =>  DynamicTranslator::auto_translate('No Invoices', $lang),
                    'stripe_checkout_link' => null,
                    'can_make_payment' => false,
                    // New fields for company-wide totals
                    'total_paid_all_invoices' => floatval($totalPaidAllInvoices),
                    'total_invoices_count' => $totalInvoicesCount,
                    'paid_invoices_count' => $paidInvoicesCount,
                    'payment_history_summary' => [
                        'total_amount_paid' => floatval($totalPaidAllInvoices),
                        'total_invoices' => $totalInvoicesCount,
                        'paid_invoices' => $paidInvoicesCount,
                        'pending_invoices' => $totalInvoicesCount - $paidInvoicesCount
                    ]
                ]
            ];
            // Add last payment from any invoice if found
            if ($latestCompanyPayment) {
                $responseData['data']['last_payment'] = [
                    'amount' => floatval($latestCompanyPayment->amount),
                    'date' => Carbon::parse($latestCompanyPayment->payment_date)->format('j M Y'),
                    'invoice_number' => $latestCompanyPayment->invoice->invoice_number ?? 'N/A'
                ];
            }
            return $responseData;
        }
        // Calculate amounts for current invoice
        $taxAmount = $invoice->total_amount * ($invoice->tax_percentage / 100);
        $grandTotal = $invoice->total_amount + $taxAmount;
        $totalPaid = $invoice->calculateTotalPaid();
        $amountDue = max(0, $grandTotal - $totalPaid);
        // Get last payment - use the latest payment from ANY invoice for this company
        $lastPayment = null;
       
        if ($latestCompanyPayment) {
            $lastPayment = [
                'amount' => floatval($latestCompanyPayment->amount),
                'date' => Carbon::parse($latestCompanyPayment->payment_date)->format('j M Y'),
            ];
           
            Log::info("Last payment found for company:", [
                'payment_id' => $latestCompanyPayment->id,
                'amount' => $latestCompanyPayment->amount,
                'date' => $latestCompanyPayment->payment_date,
                'status' => $latestCompanyPayment->status,
                'invoice_id' => $latestCompanyPayment->invoice_id
            ]);
        } else {
            // Fallback to check payments on current invoice
            $allPayments = $invoice->stripePayments;
           
            if ($allPayments->count() > 0) {
                $latestPayment = $allPayments->first();
                $lastPayment = [
                    'amount' => floatval($latestPayment->amount),
                    'date' => Carbon::parse($latestPayment->payment_date)->format('j M Y'),
                    'invoice_number' => $invoice->invoice_number
                ];
            } else {
                Log::info("No payments found for company {$companyId}");
            }
        }
        $successfulPayments = $invoice->stripePayments->whereIn('status', ['succeeded', 'paid', 'completed', 'success']);
        // Determine payment status
        $paymentStatus = DynamicTranslator::auto_translate(
            $this->determinePaymentStatus($amountDue, $grandTotal, $totalPaid),
            $lang
        );
        // Generate Stripe link based on status and amount due
        $stripeLink = null;
        if ($amountDue > 0 && in_array($invoice->status, ['unpaid', 'partially_paid', 'pending'])) {
            try {
                $stripeResult = $this->processStripeCheckout($invoice->id);
                $stripeLink = $stripeResult['checkout_url'] ?? null;
               
                Log::info("🔄 Stripe checkout link generated:", [
                    'stripe_link' => $stripeLink,
                    'invoice_id' => $invoice->id,
                    'company_id' => $invoice->company_id,
                    'status' => $invoice->status,
                    'amount_due' => $amountDue
                ]);
            } catch (\Exception $stripeException) {
                Log::error("❌ Failed to generate Stripe link: " . $stripeException->getMessage());
            }
        } else {
            Log::info("Stripe link not generated - conditions not met:", [
                'amount_due' => $amountDue,
                'invoice_status' => $invoice->status,
                'stripe_link_generated' => false
            ]);
        }
        // Check if invoice is paid - based on status or amount due
        $isInvoicePaid = ($invoice->status === 'paid') || ($amountDue === 0 && $totalPaid > 0);

        // Build response data with company information
        $responseData = [
            'success' => true,
            'data' => [
                'invoice_id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number ?? 'INV-' . str_pad($invoice->id, 6, '0', STR_PAD_LEFT),
                // 'company_id' => $invoice->company_id,
                // 'company_name' => DynamicTranslator::auto_translate($invoice->company->name ?? 'N/A', $lang),
                // 'company_email' => $invoice->company->email ?? null,
                // 'company_phone' => $invoice->company->phone ?? null,
                // 'company_address' => DynamicTranslator::auto_translate($invoice->company->address ?? '', $lang),
                'created_date' => Carbon::parse($invoice->created_date)->format('j M Y'),
                // Conditionally set due_date: if paid, show 'N/A', otherwise show actual due date
                'due_date' => $isInvoicePaid ? 
                    DynamicTranslator::auto_translate('N/A', $lang) : 
                    Carbon::parse($invoice->due_date)->format('m/d/Y'),
                // 'billing_type' => DynamicTranslator::auto_translate($invoice->billing_type, $lang),
                // 'billing_frequency' => DynamicTranslator::auto_translate($invoice->billing_frequency, $lang),
                'subtotal' => floatval($invoice->total_amount),
                'tax_percentage' => floatval($invoice->tax_percentage),
                'tax_amount' => $taxAmount,
                'grand_total' => $grandTotal,
                'total_paid' => $totalPaid, // Current invoice paid amount
                'amount_due' => $amountDue,
                // 'invoice_notes' =>  DynamicTranslator::auto_translate($invoice->invoice_notes ?? '', $lang),
                'status' => $invoice->status,
                'last_payment' => $lastPayment,
                'payment_status' => $paymentStatus,
                // New fields for company-wide totals
                'total_paid_all_invoices' => floatval($totalPaidAllInvoices),
                // 'total_invoices_count' => $totalInvoicesCount,
                // 'paid_invoices_count' => $paidInvoicesCount,
                // 'payment_history_summary' => [
                //     'total_amount_paid' => floatval($totalPaidAllInvoices),
                //     'total_invoices' => $totalInvoicesCount,
                //     'paid_invoices' => $paidInvoicesCount,
                //     'pending_invoices' => $totalInvoicesCount - $paidInvoicesCount
                // ]
            ]
        ];
        // Include Stripe checkout link
        if ($stripeLink) {
            $responseData['data']['stripe_checkout_link'] = $stripeLink;
            $responseData['data']['can_make_payment'] = true;
        } else {
            $responseData['data']['can_make_payment'] = false;
            $responseData['data']['stripe_checkout_link'] = null;
        }
        return $responseData;
    } catch (\Exception $e) {
        Log::error("fetchInvoiceDetails Error: " . $e->getMessage());
        return [
            'success' => false,
            'message' => 'Failed to fetch invoice details',
            'error' => $e->getMessage()
        ];
    }
}


/**
 * Determine payment status based on amounts
 */
private function determinePaymentStatus($amountDue, $grandTotal, $totalPaid)
{
    if ($amountDue <= 0) {
        return 'Paid';
    } elseif ($totalPaid > 0) {
        return 'Partially Paid';
    } else {
        return 'Pending';
    }
}
}

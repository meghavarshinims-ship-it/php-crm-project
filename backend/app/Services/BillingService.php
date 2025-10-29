<?php

namespace App\Services;

use App\Models\Billing;
use App\Models\Invoice;
use App\Models\StripeLog;
use App\Models\Company;
use Illuminate\Support\Facades\DB;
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
            $query->select('id', 'name', 'email'); // Including company details like name and email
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
                'company_name' => $billing->company->name ?? 'N/A', // Adding company name to the result
            ];
        });

        return $billings;
    }

    // Create a new billing record
    public function createBilling(Request $request)
    {
        return DB::transaction(function () use ($request) {
            try {
                $data = $request->validated();

                \Log::info('Billing creation data:', $data);

                // Fetch company by company_id
                $company = Company::find($data['company_id']);
                if (!$company) {
                    throw new \Exception("Company not found");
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
                ];

                \Log::info('Final billing data for creation:', $billingData);

                // Create the billing record
                $billing = Billing::create($billingData);

                \Log::info('Billing created successfully:', ['id' => $billing->id]);

                return [
                    'billing' => $billing->load('company'), // Load the company details
                    'invoice' => null // You can later create an invoice here if needed
                ];
            } catch (\Exception $e) {
                \Log::error('Billing creation failed: ' . $e->getMessage());
                \Log::error('Stack trace: ' . $e->getTraceAsString());
                throw new \Exception("Failed to create billing: " . $e->getMessage());
            }
        });
    }

    // Show a specific billing entry
    public function showBilling($id)
    {
        return Billing::with('company')->findOrFail($id);
    }

    // Update billing record
    public function updateBilling(Request $request, $id)
    {
        return DB::transaction(function () use ($request, $id) {
            try {
                $billing = Billing::findOrFail($id);
            } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
                throw new \Exception("Billing record with ID {$id} not found.");
            }

            $originalCost = $billing->cost;
            $originalTax = $billing->tax_percentage;
            $billing_type = $billing->billing_type;
            $original_billing_frequency = $billing->billing_frequency;

            $data = $request->validated();

            $billing->update($data);

            $invoice = null;

            // Optional invoice creation based on changes
            if (
                $originalCost != $request->cost ||
                $originalTax != ($request->tax_percentage ?? 0) ||
                $billing_type !== $request->billing_type ||
                $original_billing_frequency !== $request->billing_frequency
            ) {
                // Invoice creation logic can go here if needed
                // $invoice = $this->createInvoice($data);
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
    public function getFormData()
    {
        // Get active companies for the dropdown
        $companies = Company::where('is_delete', 0)
            ->orderBy('name', 'asc')
            ->get(['name']); // Fetch company id and name for dropdown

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

    // Get form data for editing a billing record
    public function getEditData($id)
    {
        $billing = Billing::with('company')->findOrFail($id);
        $formData = $this->getFormData();
        return array_merge(['billing' => $billing], $formData);
    }

    private function createInvoice($data, $company)
    {
        $year = now()->year;
        $month = now()->month;
        $billingDate = str_pad($data['billing_date'], 2, '0', STR_PAD_LEFT);
        $billingMonth = str_pad($data['billing_month'], 2, '0', STR_PAD_LEFT);

        $createdDate = Carbon::createFromFormat('Y-m-d', "$year-$billingMonth-$billingDate");

        if ($data['billing_frequency'] === 'monthly') {
            $createdDate = Carbon::createFromFormat('Y-m-d', "$year-$month-$billingDate");
        }

        $dueDate = (clone $createdDate)->addDays((int) $data['billing_due_days']);

        $employeeCount = ($data['billing_type'] === 'employee')
            ? max(1, $company->employee_count ?? 1)
            : 1;

        $baseCost = $data['cost'];
        $totalCost = ($data['billing_type'] === 'employee')
            ? $baseCost * $employeeCount
            : $baseCost;

        // Existing unpaid invoice
        $existingInvoice = Invoice::where('company_id', $data['company_id'])
            ->whereMonth('created_date', $createdDate->month)
            ->whereYear('created_date', $createdDate->year)
            ->where('status', 'unpaid')
            ->first();

        if ($existingInvoice) {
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
            ]);
            return $existingInvoice;
        }

        return Invoice::create([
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
        ]);
    }

    private function sendInvoiceMail($invoice, $company, $data, $dueDays, $invoiceNotes)
    {
        $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
        $totalAmount = round($invoice->total_amount + $taxAmount, 2);
        $paidAmount = $invoice->paid_amount ?? 0.00;

        $invoiceMailData = [
            'id' => $invoice->id,
            'c_name' => $company->name ?? '',
            'due_date' => $invoice->due_date ?? now()->addDays($dueDays)->toDateString(),
            'created_date' => $invoice->created_date ?? now()->toDateString(),
            'billing_type' => $invoice->billing_type,
            'billing_frequency' => $invoice->billing_frequency,
            'total_amount' => $invoice->total_amount,
            'paid_amount' => $paidAmount,
            'invoice_notes' => $invoiceNotes,
            'tax_percentage' => $invoice->tax_percentage,
        ];

        Mail::to([$company->email ?? ''])->bcc(['vikas@skadits.com'])->send(
            new InvoiceMail(
                $invoiceMailData,
                '',
                $totalAmount,
                $taxAmount,
                $totalAmount,
                $paidAmount,
                'Trackforce Billing Invoice'
            )
        );
    }

    public function processStripeCheckout($invoiceId)
    {
        $invoice = Invoice::findOrFail($invoiceId);

        if ($invoice->status === 'paid') {
            throw new \Exception('Invoice already paid.');
        }

        $existingSession = StripeLog::where('invoice_id', $invoice->id)
            ->whereIn('status', ['created', 'pending'])
            ->latest()
            ->first();

        if ($existingSession) {
            $sessionUrl = $existingSession->response_payload['url'] ?? null;
            if ($sessionUrl) {
                return ['checkout_url' => $sessionUrl];
            } else {
                throw new \Exception('A payment session is already in progress');
            }
        }

        $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
        $totalAmount = round($invoice->total_amount + $taxAmount, 2);
        $paidAmount = $invoice->paid_amount ?? 0.00;
        $totalAmount -= $paidAmount;
        $amountInCents = (int) round($totalAmount * 100);

        \Stripe\Stripe::setApiKey(config('services.stripe.secret'));

        $payload = [
            'payment_method_types' => ['card'],
            'line_items' => [[
                'price_data' => [
                    'currency' => 'usd',
                    'product_data' => [
                        'name' => 'Invoice Payment #' . $invoice->id,
                    ],
                    'unit_amount' => $amountInCents,
                ],
                'quantity' => 1,
            ]],
            'mode' => 'payment',
            'success_url' => config('app.frontend_url') . '/payment/success?session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => config('app.frontend_url') . '/payment/cancel?session_id={CHECKOUT_SESSION_ID}',
        ];

        $session = \Stripe\Checkout\Session::create($payload);

        StripeLog::create([
            'invoice_id' => $invoice->id,
            'stripe_session_id' => $session->id,
            'status' => 'created',
            'request_payload' => $payload,
            'response_payload' => $session->toArray(),
        ]);

        return ['checkout_url' => $session->url];
    }
}

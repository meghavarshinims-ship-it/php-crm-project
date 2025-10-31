<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BillingRequest;
use App\Services\BillingService;
use Illuminate\Http\Request;
use App\Helpers\ApiResponse;
use App\Constants\ApiResponseMessage;
use Illuminate\Support\Facades\DB;
use App\Mail\InvoiceMail;
use App\Models\Billing;
use App\Models\Invoice;
use App\Models\StripeLog;
use Carbon\Carbon;
use Illuminate\Support\Facades\Mail;
use Stripe\Stripe;
use Stripe\Checkout\Session;

class BillingController extends Controller
{
    protected BillingService $billingService;

    public function __construct(BillingService $billingService)
    {
        $this->billingService = $billingService;
    }

    /** ✅ List all billings */
    public function index(Request $request)
    {
        return ApiResponse::send(fn() => $this->billingService->listBillings($request));
    }

    /** ✅ Store new billing with duplicate handling */
public function store(BillingRequest $request)
{
    try {
        $result = $this->billingService->createBilling($request);
        
        // Check if it's a duplicate response
        if (isset($result['duplicate']) && $result['duplicate'] === true) {
            return ApiResponse::send(
                fn() => $result,
                $result['message'] ?? 'A billing record with these details already exists.',
                409,
                false
            );
        }

        // Success response
        return ApiResponse::send(
            fn() => $result,
            ApiResponseMessage::BILLING_CREATED,
            201
        );
        
    } catch (\Exception $e) {
        return ApiResponse::send(
            fn() => ['error' => $e->getMessage()],
            'Failed to create billing: ' . $e->getMessage(),
            500,
            false
        );
    }

}
    /** ✅ Show billing */
    public function show($id)
    {
        return ApiResponse::send(fn() => $this->billingService->showBilling($id));
    }

    /** ✅ Update billing */
    public function update(BillingRequest $request, $id)
    {
        return ApiResponse::send(
            fn() => $this->billingService->updateBilling($request, $id),
            ApiResponseMessage::BILLING_UPDATED
        );
    }

    /** ✅ Delete billing */
    public function destroy($id)
    {
        return ApiResponse::send(function () use ($id) {
            $this->billingService->deleteBilling($id);
            return null;
        }, ApiResponseMessage::BILLING_DELETED);
    }

    /** ✅ Add form dropdowns */
    public function add()
    {
        return ApiResponse::send(fn() => $this->billingService->getFormData());
    }

    /** ✅ Edit form data */
    public function edit($id)
    {
        return ApiResponse::send(fn() => $this->billingService->getEditData($id));
    }

    /** ✅ Billing list for DataTables */
    public function list(Request $request)
    {
        return ApiResponse::send(function () use ($request) {
            $billings = Billing::with(['company' => fn($q) => $q->select('id', 'name')])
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
                ->orderByDesc('created_at')
                ->get();

            return [
                'data' => $billings->map(function ($billing) {
                    $tax = ($billing->cost * ($billing->tax_percentage ?? 0)) / 100;
                    $total = $billing->cost + $tax;

                    return [
                        'id' => $billing->id,
                        'company_name' => $billing->company->name ?? 'N/A',
                        'billing_type' => ($billing->billing_type == 'employee' ? 'Per ' : '') . ucfirst($billing->billing_type),
                        'billing_frequency' => ucfirst($billing->billing_frequency),
                        'created_date' => Carbon::parse($billing->created_at)->format('m/d/Y'),
                        'bill_date' => $this->formatBillDate($billing),
                        'amount' => '$' . number_format($total, 2),
                        'action' => $this->getActionButtons($billing->id),
                    ];
                }),
            ];
        });
    }

 /** ✅ Add payment to existing invoice */
public function addPaymentToInvoice(Request $request, $invoiceId)
{
    try {
        $result = $this->billingService->addPaymentToInvoice($request, $invoiceId);
        return $result;

    } catch (\Exception $e) {
        return ApiResponse::send(
            fn() => ['error' => $e->getMessage()],
            'Failed to add payment: ' . $e->getMessage(),
            500,
            false
        );
    }
}

    /** ✅ Get invoice details with payments */
    public function getInvoiceDetails($invoiceId)
    {
        try {
            $result = $this->billingService->getInvoiceWithPayments($invoiceId);
            return ApiResponse::send(fn() => $result);
        } catch (\Exception $e) {
            return ApiResponse::send(
                fn() => ['error' => $e->getMessage()],
                'Failed to fetch invoice details: ' . $e->getMessage(),
                500,
                false
            );
        }
    }

   /** ✅ Get invoice payment history */
public function getInvoicePayments($invoiceId)
{
    return ApiResponse::send(function () use ($invoiceId) {
        $payments = \App\Models\StripePayment::where('invoice_id', $invoiceId)
            ->orderBy('created_at', 'desc')
            ->get();

        return [
            'payments' => $payments,
            'total_payments' => $payments->where('status', 'completed')->sum('amount')
        ];
    });
}

/** ✅ Stripe checkout */
/** ✅ Stripe checkout */
public function showCheckout(Request $request)
{
    try {
        $invoiceId = base64_decode($request->invoice);
        $invoice = Invoice::find($invoiceId);

        if (!$invoice) {
            return ApiResponse::send(
                fn() => ['error' => 'Invoice not found'],
                'Invoice not found.',
                404,
                false
            );
        }

        if ($invoice->status === 'paid') {
            return ApiResponse::send(
                fn() => ['error' => 'Invoice already paid'],
                'Invoice already paid.',
                400,
                false
            );
        }

        $existingSession = StripeLog::where('invoice_id', $invoice->id)
            ->whereIn('status', ['created', 'pending'])
            ->latest()
            ->first();

        if ($existingSession && ($sessionUrl = $existingSession->response_payload['url'] ?? null)) {
            return ApiResponse::send(fn() => ['checkout_url' => $sessionUrl]);
        }

        $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
        $totalAmount = round($invoice->total_amount + $taxAmount - ($invoice->paid_amount ?? 0), 2);
        $amountInCents = (int) round($totalAmount * 100);

        Stripe::setApiKey(config('services.stripe.secret'));

        // ✅ POINT TO FRONTEND SUCCESS PAGE
        $successUrl = config('app.frontend_url') . '/payment/success?session_id={CHECKOUT_SESSION_ID}';
        $cancelUrl = config('app.frontend_url') . '/payment/cancel?session_id={CHECKOUT_SESSION_ID}';

        $payload = [
            'payment_method_types' => ['card'],
            'line_items' => [[
                'price_data' => [
                    'currency' => 'usd',
                    'product_data' => [
                        'name' => 'Invoice #' . $invoice->id,
                        'description' => 'Payment for invoice #' . str_pad($invoice->id, 4, '0', STR_PAD_LEFT),
                    ],
                    'unit_amount' => $amountInCents,
                ],
                'quantity' => 1,
            ]],
            'mode' => 'payment',
            'success_url' => $successUrl, // ✅ Points to frontend
            'cancel_url' => $cancelUrl,   // ✅ Points to frontend
            'customer_email' => $invoice->company->email ?? null,
        ];

        $session = Session::create($payload);

        StripeLog::create([
            'invoice_id' => $invoice->id,
            'stripe_session_id' => $session->id,
            'status' => 'created',
            'request_payload' => $payload,
            'response_payload' => $session->toArray(),
        ]);

        return ApiResponse::send(fn() => ['checkout_url' => $session->url]);

    } catch (\Exception $e) {
        return ApiResponse::send(
            fn() => ['error' => $e->getMessage()],
            $e->getMessage(),
            500,
            false
        );
    }
}

    /** ✅ Process Stripe checkout for existing invoice */
    public function processStripeCheckout($invoiceId)
    {
        try {
            $result = $this->billingService->processStripeCheckout($invoiceId);
            return ApiResponse::send(fn() => $result);
        } catch (\Exception $e) {
            return ApiResponse::send(
                fn() => ['error' => $e->getMessage()],
                $e->getMessage(),
                500,
                false
            );
        }
    }

/** ✅ Handle Stripe success */
/** ✅ Handle Stripe success */
public function handlePaymentSuccess(Request $request)
{
    $sessionId = $request->get('session_id');
    
    if (!$sessionId) {
        // Redirect to frontend error page
        $errorUrl = config('app.frontend_url') . '/payment/error?message=' . urlencode('Missing session ID');
        return redirect()->away($errorUrl);
    }

    \Stripe\Stripe::setApiKey(config('services.stripe.secret'));
    
    try {
        // 1. Retrieve session from Stripe
        $session = \Stripe\Checkout\Session::retrieve($sessionId);

        // 2. Determine status
        $paymentStatus = $session->payment_status === 'paid' ? 'succeeded' : 'failed';

        // 3. Update StripeLog
        $log = StripeLog::where('stripe_session_id', $sessionId)->first();

        if (!$log) {
            $errorUrl = config('app.frontend_url') . '/payment/error?message=' . urlencode('Payment session not found');
            return redirect()->away($errorUrl);
        }

        $log->update([
            'status' => $paymentStatus,
            'response_payload' => $session->toJSON(),
        ]);

        // 4. Update related invoice if payment succeeded
        if ($paymentStatus === 'succeeded') {
            $invoice = Invoice::find($log->invoice_id);
            
            if ($invoice && $invoice->status !== 'paid') {
                $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
                $totalAmount = $invoice->total_amount + $taxAmount;
                
                $invoice->update([
                    'status' => 'paid',
                    'payment_date' => now(),
                    'paid_amount' => $totalAmount,
                    'payment_method' => 'card',
                ]);

                // Create invoice payment record
                InvoicePayment::create([
                    'invoice_id' => $invoice->id,
                    'payment_date' => now(),
                    'payment_method' => 'card',
                    'transaction_number' => $session->payment_intent,
                    'paid_amount' => $totalAmount,
                    'status' => 'paid',
                    'notes' => 'Paid via Stripe',
                ]);
            }
        }

        // ✅ Redirect to React frontend success page with invoice data
        $frontendUrl = env('FRONTEND_URL') . '/payment-success?' . http_build_query([

            'invoice_id' => $log->invoice_id ?? null,
        ]);

        return redirect()->away($frontendUrl);

    } catch (\Exception $e) {
        \Log::error('Stripe payment success error: ' . $e->getMessage());
        
        // Redirect to frontend error page
        $errorUrl = config('app.frontend_url') . '/payment/error?message=' . urlencode('Payment verification failed: ' . $e->getMessage());
        return redirect()->away($errorUrl);
    }
}

    /** ✅ Handle payment cancel */
    public function handlePaymentCancel(Request $request)
    {
        $sessionId = $request->get('session_id');
        if ($sessionId) {
            StripeLog::where('stripe_session_id', $sessionId)->update(['status' => 'failed']);
        }
        return ApiResponse::send(fn() => ['message' => 'Payment cancelled']);
    }

    // ========== INVOICE METHODS ==========

    /** ✅ Download invoice data */
    public function downloadPdf($invoiceId)
    {
        return ApiResponse::send(function () use ($invoiceId) {
            $invoice = Invoice::find($invoiceId);
            if (!$invoice) throw new \Exception('Invoice not found.');

            $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
            $totalAmount = $invoice->total_amount + $taxAmount;
            $amountDue = $totalAmount - ($invoice->paid_amount ?? 0);

            return [
                'invoice' => $invoice,
                'tax_amount' => $taxAmount,
                'total_amount' => $totalAmount,
                'amount_due' => $amountDue,
                'pdf_data' => [
                    'invoice_id' => $invoice->id,
                    'company_name' => $this->getCompanyName($invoice->company_id),
                    'created_date' => $invoice->created_date,
                    'due_date' => $invoice->due_date,
                    'total_amount' => $invoice->total_amount,
                    'tax_percentage' => $invoice->tax_percentage,
                    'tax_amount' => $taxAmount,
                    'amount_due' => $amountDue,
                    'billing_type' => $invoice->billing_type,
                    'billing_frequency' => $invoice->billing_frequency,
                    'invoice_notes' => $invoice->invoice_notes,
                ],
            ];
        });
    }

    /** ✅ Send invoice email */
    public function sendInvoiceEmail($invoiceId)
    {
        return ApiResponse::send(function () use ($invoiceId) {
            $invoice = Invoice::with('company')->find($invoiceId);
            if (!$invoice) {
                throw new \Exception('Invoice not found.');
            }

            $data = [
                'billing_due_days' => $invoice->due_days,
                'invoice_notes' => $invoice->invoice_notes
            ];

            // Use reflection to call the private method from service
            $reflection = new \ReflectionClass($this->billingService);
            $method = $reflection->getMethod('sendInvoiceMail');
            $method->setAccessible(true);
            $method->invoke($this->billingService, $invoice, $invoice->company, $data);

            return ['message' => 'Invoice email sent successfully'];
        });
    }

    // ========== OPTIONS METHODS ==========

    /** ✅ Get billing frequency options */
    public function getBillingFrequencyOptions()
    {
        return ApiResponse::send(fn() => [
            ['value' => 'monthly', 'label' => 'Monthly'],
            ['value' => 'quarterly', 'label' => 'Quarterly'],
            ['value' => 'yearly', 'label' => 'Yearly'],
        ]);
    }

    /** ✅ Get billing type options */
    public function getBillingTypeOptions()
    {
        return ApiResponse::send(fn() => [
            ['value' => 'flat', 'label' => 'Flat Rate'],
            ['value' => 'employee', 'label' => 'Per Employee'],
        ]);
    }

    
    /** ✅ Get months options */
    public function getMonths()
    {
        return ApiResponse::send(fn() => [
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
        ]);
    }

    // ========== UTILITY METHODS ==========

    /** ✅ Get company employee count */
    public function getCompanyEmployeeCount($companyId)
    {
        return ApiResponse::send(function () use ($companyId) {
            $count = DB::table('employees')
                ->where('company_id', $companyId)
                ->where('is_deleted', 0)
                ->count();

            return ['employee_count' => $count];
        });
    }

    /** ✅ Get ordinal number */
    public function ordinal($number)
    {
        if (($number / 10) % 10 != 1) {
            return match ($number % 10) {
                1 => $number . 'st',
                2 => $number . 'nd',
                3 => $number . 'rd',
                default => $number . 'th',
            };
        }
        return $number . 'th';
    }

    /** ✅ Helpers */
    private function formatBillDate($billing)
    {
        $months = [
            1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr', 5 => 'May', 6 => 'Jun',
            7 => 'Jul', 8 => 'Aug', 9 => 'Sep', 10 => 'Oct', 11 => 'Nov', 12 => 'Dec',
        ];
        $day = $this->ordinal($billing->billing_date);
        return ($billing->billing_month && $billing->billing_frequency !== 'monthly')
            ? "$day {$months[$billing->billing_month]}"
            : $day;
    }

    private function getActionButtons($id)
    {
        $editUrl = route('billing.edit', ['id' => $id]);
        return [
            'edit_url' => $editUrl,
            'delete_url' => route('billing.destroy', ['id' => $id]),
            'buttons' => '
                <button class="btn btn-sm btn-primary edit-btn" onclick="window.location.href=\'' . $editUrl . '\'">Edit</button>
                <button class="btn btn-sm btn-danger delete-btn" data-id="' . $id . '">Delete</button>
            ',
        ];
    }

    private function getCompanyName($companyId)
    {
        $company = DB::table('companies')->find($companyId);
        return $company->name ?? 'N/A';
    }
}
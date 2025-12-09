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
use App\Models\StripePayment; // ✅ ADD THIS IMPORT
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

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
        $data = $request->validated();

        if ($existing = $this->billingService->getActiveBillingForCompany((int) $data['company_id'])) {
            return ApiResponse::send(
                fn() => [
                    'duplicate' => true,
                    'billing_id' => $existing->id,
                    'message' => 'Billing record already exists for the selected company.',
                ],
                'Billing record already exists for the selected company.',
                409,
                false
            );
        }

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
    public function add(Request $request)
    {
       

        return ApiResponse::send(fn() => $this->billingService->getFormData($request->reseller_id));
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

    public function PaymentUpdate(Request $request)
{

     try {
        $result = $this->billingService->PaymentUpdate($request);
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


public function getOrganizations(Request $request)
{
    $type = $request->query('type', 'companies'); // Default to companies
    
    if ($type === 'resellers') {
        return $this->getResellers();
    } else {
        return $this->getCompanies();
    }
}
/** ✅ Get companies without reseller */
public function getCompanies()
{
    try {
        $companies = $this->billingService->getCompanies();
        return $companies; // This returns the response directly from service
    } catch (\Exception $e) {
        return ApiResponse::send(
            fn() => ['error' => $e->getMessage()],
            'Failed to fetch companies: ' . $e->getMessage(),
            500,
            false
        );
    }
}


/** ✅ Get resellers only */
public function getResellers()
{
    try {
        $resellers = $this->billingService->getResellers();
        return $resellers;
    } catch (\Exception $e) {
        return ApiResponse::send(
            fn() => ['error' => $e->getMessage()],
            'Failed to fetch resellers: ' . $e->getMessage(),
            500,
            false
        );
    }
}

public function SendInvoiceWithStripe($id) {

      try {
        $result = $this->billingService->SendInvoiceWithStripe($id);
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
/** ✅ Stripe checkout with partial payment support */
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
            ->whereIn('status', ['paid', 'partially_paid']) // Updated status check
            ->latest()
            ->first();

        if ($existingSession && ($sessionUrl = $existingSession->response_payload['url'] ?? null)) {
            return ApiResponse::send(fn() => ['checkout_url' => $sessionUrl]);
        }

        // Calculate amount due (total - already paid)
        $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
        $totalAmount = round($invoice->total_amount + $taxAmount, 2);
        $paidAmount = $invoice->paid_amount ?? 0;
        $amountDue = $totalAmount - $paidAmount;

        if ($amountDue <= 0) {
            return ApiResponse::send(
                fn() => ['error' => 'No amount due'],
                'Invoice already fully paid.',
                400,
                false
            );
        }

        $amountInCents = (int) round($amountDue * 100);

        Stripe::setApiKey(config('services.stripe.secret'));

        $successUrl = config('app.frontend_url') . '/payment-success?session_id={CHECKOUT_SESSION_ID}';
        $cancelUrl = config('app.frontend_url') . '/payment/cancel?session_id={CHECKOUT_SESSION_ID}';

        $payload = [
            'payment_method_types' => ['card'],
            'line_items' => [[
                'price_data' => [
                    'currency' => 'usd',
                    'product_data' => [
                        'name' => 'Invoice #' . str_pad($invoice->id, 4, '0', STR_PAD_LEFT),
                        'description' => 'Payment for invoice #' . str_pad($invoice->id, 4, '0', STR_PAD_LEFT),
                    ],
                    'unit_amount' => $amountInCents,
                ],
                'quantity' => 1,
            ]],
            'mode' => 'payment',
            'success_url' => $successUrl,
            'cancel_url' => $cancelUrl,
            'customer_email' => $invoice->company->email ?? null,
            'metadata' => [
                'invoice_id' => $invoice->id,
                'company_id' => $invoice->company_id,
            ],
        ];

        $session = Session::create($payload);

        StripeLog::create([
            'invoice_id' => $invoice->id,
            'stripe_session_id' => $session->id,
            'status' => 'unpaid', // Initial status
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

    /** ✅ Process Stripe checkout with Connect account for existing invoice */
    public function createStripeCheckoutWithConnect($invoiceId)
    {
        try {
            $result = $this->billingService->processStripeCheckoutWithConnect($invoiceId);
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

/** ✅ Handle Stripe success - Store payment and update invoice */
public function handlePaymentSuccess(Request $request)
{
    // Get session_id from both request body and query parameters
    $sessionId = $request->get('session_id') ?? $request->query('session_id');
    
    if (!$sessionId) {
        // For API requests, return JSON response
        if ($request->expectsJson() || $request->is('api/*')) {
            return response()->json([
                'success' => false,
                'message' => 'Missing session ID',
                'error' => 'Please provide a valid session_id parameter'
            ], 400);
        }
        
        // For web requests, redirect to frontend error page
        $errorUrl = config('app.frontend_url') . '/payment/error?message=' . urlencode('Missing session ID');
        return redirect()->away($errorUrl);
    }

    \Stripe\Stripe::setApiKey(config('services.stripe.secret'));
    
    try {
        DB::beginTransaction();

        // 1. Retrieve session and payment intent from Stripe
        $session = \Stripe\Checkout\Session::retrieve($sessionId);
        $paymentIntent = \Stripe\PaymentIntent::retrieve($session->payment_intent);
        
        // 2. Get the Stripe log entry
        $log = StripeLog::where('stripe_session_id', $sessionId)->first();

        if (!$log) {
            throw new \Exception('Payment session not found in our records');
        }

        $invoice = Invoice::with('company')->find($log->invoice_id);
        if (!$invoice) {
            throw new \Exception('Invoice not found');
        }

        // 3. Check payment status
        $paymentStatus = $paymentIntent->status;
        
        // 4. Create StripePayment record regardless of status
       // 4. Create StripePayment record regardless of status
$stripePayment = StripePayment::create([
    'invoice_id' => $invoice->id,
    'company_id' => $invoice->company_id,
    'amount' => $session->amount_total / 100,
    'payment_method' => 'card',
    'payment_date' => now(),
    'transaction_id' => $paymentIntent->id,
    'status' => $paymentStatus === 'succeeded' ? 'paid' : 'failed',
    'notes' => $paymentStatus === 'succeeded' 
        ? 'Paid via Stripe Checkout - Session: ' . $sessionId
        : 'Payment failed - Status: ' . $paymentStatus . ' - Session: ' . $sessionId,
    'stripe_session_id' => $sessionId, // ADD THIS LINE
]);

        $invoiceStatus = null;
        $newPaymentAmount = 0;
        $newPaidAmount = 0;

        // 5. Only update invoice if payment succeeded
        if ($paymentStatus === 'succeeded') {
            $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
            $totalAmount = $invoice->total_amount + $taxAmount;
            $previousPaidAmount = $invoice->paid_amount ?? 0;
            $newPaymentAmount = $session->amount_total / 100;

            if ($invoice) {
                $newPaidAmount = $previousPaidAmount + $newPaymentAmount;
                
                if ($newPaidAmount >= $totalAmount) {
                    $invoiceStatus = 'paid';
                } elseif ($newPaidAmount > 0) {
                    $invoiceStatus = 'partially_paid';
                } else {
                    $invoiceStatus = 'unpaid';
                }
                
                $invoice->update([
                    'status' => $invoiceStatus,
                    'payment_date' => $invoiceStatus === 'paid' ? now() : null,
                    'paid_amount' => $newPaidAmount,
                    'payment_method' => 'card',
                ]);
            }

            // Create invoice payment record if the model exists
            $invoicePaymentModel = 'App\\Models\\InvoicePayment';
            if (class_exists($invoicePaymentModel)) {
                call_user_func([$invoicePaymentModel, 'create'], [
                    'invoice_id' => $invoice->id,
                    'payment_date' => now(),
                    'payment_method' => 'card',
                    'transaction_number' => $paymentIntent->id,
                    'paid_amount' => $newPaymentAmount,
                    'status' => 'paid',
                    'notes' => 'Paid via Stripe Checkout',
                ]);
            }
        }

        // 6. Update StripeLog status
        $logStatus = $paymentStatus === 'succeeded' ? $invoiceStatus : 'failed';
        $log->update([
            'status' => $logStatus,
            'response_payload' => array_merge($session->toArray(), [
                'payment_intent' => $paymentIntent->toArray(),
                'payment_status' => $paymentStatus,
                'stripe_payment_id' => $stripePayment->id
            ]),
        ]);

        DB::commit();

        // 7. Send success email if payment succeeded
        $emailSent = false;
        $emailError = null;
        if ($paymentStatus === 'succeeded') {
            try {
                $this->sendPaymentSuccessEmail($invoice, $stripePayment, $newPaymentAmount);
                Log::info('✅ Payment success email sent for invoice #' . $invoice->id);
                $emailSent = true;
            } catch (\Exception $emailException) {
                $emailError = $emailException->getMessage();
                Log::error('❌ Failed to send payment success email: ' . $emailError);
            }
        }

        // 8. Return appropriate response based on request type
       /* if ($request->expectsJson() || $request->is('api/*')) {
            // API/Postman response
            return response()->json([
                'success' => true,
                'message' => 'Payment processed successfully',
                'payment_status' => $paymentStatus,
                'invoice_status' => $invoiceStatus,
                'email_sent' => $emailSent,
                'email_error' => $emailError,
                'data' => [
                    'invoice_id' => $invoice->id,
                    'invoice_number' => $invoice->invoice_number,
                    'session_id' => $sessionId,
                    'payment_id' => $stripePayment->id,
                    'amount_paid' => $newPaymentAmount,
                    'total_paid' => $newPaidAmount,
                    'company_email' => $invoice->company->email ?? null,
                ]
            ]);
        } else {*/

            // Web request - redirect to frontend
            if ($paymentStatus === 'succeeded') {
                $frontendUrl = config('app.frontend_url') . '/payment-success?' . http_build_query([
                    'invoice_id' => $invoice->id,
                  //  'session_id' => $sessionId,
                  //  'payment_id' => $stripePayment->id,
                  //  'status' => $invoiceStatus ?? $invoice->status,
                  //  'amount_paid' => $newPaymentAmount,
                  //  'total_paid' => $newPaidAmount,
                  //  'payment_status' => 'paid'
                ]);

                return redirect()->away($frontendUrl);
            } else {
                $errorUrl = config('app.frontend_url') . '/payment/error?' . http_build_query([
                    'message' => 'Payment failed with status: ' . $paymentStatus,
                    'session_id' => $sessionId,
                    'payment_id' => $stripePayment->id,
                    'invoice_id' => $invoice->id
                ]);

                return redirect()->away($errorUrl);
            }
      //  }

    } catch (\Exception $e) {
        DB::rollBack();
        
        Log::error('Stripe payment processing error: ' . $e->getMessage());
        
        try {
            if (isset($sessionId)) {
                StripeLog::where('stripe_session_id', $sessionId)->update(['status' => 'failed']);
            }
        } catch (\Exception $logException) {
            Log::error('Failed to update StripeLog: ' . $logException->getMessage());
        }
        
        // Return appropriate error response
        if ($request->expectsJson() || $request->is('api/*')) {
            return response()->json([
                'success' => false,
                'message' => 'Payment processing failed',
                'error' => $e->getMessage(),
                'session_id' => $sessionId
            ], 500);
        } else {
            $errorUrl = config('app.frontend_url') . '/payment/error?message=' . urlencode('Payment processing failed: ' . $e->getMessage());
            return redirect()->away($errorUrl);
        }
    }
}
/** ✅ Send payment success email */
private function sendPaymentSuccessEmail($invoice, $stripePayment, $amountPaid)
{
    try {
        $company = $invoice->company;
        
        // Calculate amounts
        $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
        $totalAmount = $invoice->total_amount + $taxAmount;
        $remainingBalance = $totalAmount - $invoice->paid_amount;

        // Prepare email data
        $mailData = [
            'company_name' => $company->name ?? 'N/A',
            'invoice_id' => str_pad($invoice->id, 4, '0', STR_PAD_LEFT),
            'invoice_date' => $invoice->created_date ? Carbon::parse($invoice->created_date)->format('F j, Y') : 'N/A',
            'payment_date' => now()->format('F j, Y'),
            'transaction_id' => $stripePayment->transaction_id,
            'amount_paid' => number_format($amountPaid, 2),
            'total_paid' => number_format($invoice->paid_amount, 2),
            'total_amount' => number_format($totalAmount, 2),
            'remaining_balance' => number_format($remainingBalance, 2),
            'payment_method' => 'Credit Card (Stripe)',
            'invoice_status' => $invoice->status,
            'is_fully_paid' => $remainingBalance <= 0,
        ];

        // Send email to your address instead of company email
        Mail::to('meghavarshini@skadits.com')
            ->send(new \App\Mail\PaymentSuccessMail($mailData));

        Log::info('Payment success email sent to: meghavarshini@skadits.com');

    } catch (\Exception $e) {
        Log::error('Error sending payment success email: ' . $e->getMessage());
        throw $e; // Re-throw to be handled by caller
    }
}
public function testInvoiceEmail($invoiceId)
{
    try {
        // Get the specific invoice by ID
        $invoice = Invoice::with('company')->find($invoiceId);

        if (!$invoice) {
            return response()->json([
                'success' => false,
                'message' => 'Invoice not found! Please provide a valid invoice ID.'
            ], 404);
        }

        if (!$invoice->company) {
            return response()->json([
                'success' => false,
                'message' => 'Company not found for this invoice!'
            ], 404);
        }

        $billingService = app(\App\Services\BillingService::class);
        
        // Use reflection to call private method
        $reflection = new \ReflectionClass($billingService);
        $method = $reflection->getMethod('sendInvoiceMail');
        $method->setAccessible(true);
        
        $data = [
            'billing_due_days' => $invoice->due_days,
            'invoice_notes' => $invoice->invoice_notes
        ];
        
        $method->invoke($billingService, $invoice, $invoice->company, $data);
        
        return response()->json([
            'success' => true,
            'message' => 'Invoice email sent successfully',
            'data' => [
                'invoice_id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'company_email' => $invoice->company->email,
                'amount' => $invoice->total_amount,
                'status' => $invoice->status
            ]
        ]);

    } catch (\Exception $e) {
        Log::error('Test invoice email error: ' . $e->getMessage());
        return response()->json([
            'success' => false,
            'message' => 'Error sending invoice email',
            'error' => $e->getMessage()
        ], 500);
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

// Add this to your BillingController
public function testPaymentDirect(Request $request)
{
    try {
        DB::beginTransaction();

        // Get any invoice for testing
        $invoice = Invoice::with('company')->first();
        
        if (!$invoice) {
            return response()->json([
                'success' => false,
                'message' => 'No invoices found for testing'
            ], 404);
        }

        // Create a fake session ID for testing
        $sessionId = 'cs_test_' . uniqid();
        
        // Create StripeLog
        $stripeLog = StripeLog::create([
            'invoice_id' => $invoice->id,
            'stripe_session_id' => $sessionId,
            'status' => 'pending',
            'request_payload' => ['test' => true],
            'response_payload' => null,
        ]);

        // Create StripePayment
        $stripePayment = StripePayment::create([
            'invoice_id' => $invoice->id,
            'company_id' => $invoice->company_id,
            'amount' => 100.00,
            'payment_method' => 'card',
            'payment_date' => now(),
            'transaction_id' => 'pi_' . uniqid(),
            'status' => 'paid',
            'notes' => 'TEST PAYMENT - Direct test',
        ]);

        // Update invoice
        $invoice->update([
            'status' => 'paid',
            'payment_date' => now(),
            'paid_amount' => 100.00,
            'payment_method' => 'card',
        ]);

        // Update StripeLog
        $stripeLog->update([
            'status' => 'paid',
            'response_payload' => ['test' => true],
        ]);

        DB::commit();

        // Send email
        $emailSent = false;
        try {
            $this->sendPaymentSuccessEmail($invoice, $stripePayment, 100.00);
            $emailSent = true;
        } catch (\Exception $e) {
            Log::error('Email error: ' . $e->getMessage());
        }

        return response()->json([
            'success' => true,
            'message' => 'Direct test completed',
            'session_id' => $sessionId,
            'email_sent' => $emailSent,
            'data' => [
                'invoice_id' => $invoice->id,
                'payment_id' => $stripePayment->id
            ]
        ]);

    } catch (\Exception $e) {
        DB::rollBack();
        return response()->json([
            'success' => false,
            'message' => 'Test failed: ' . $e->getMessage()
        ], 500);
    }
}
/** ✅ TEST ENDPOINT: Test payment success email */
public function testPaymentEmailAdvanced(Request $request, $invoiceId = null)
{
    try {
        // If no invoice ID provided, create a mock one
        if (!$invoiceId) {
            return $this->testWithMockData($request);
        }

        $invoice = Invoice::with('company')->find($invoiceId);
        if (!$invoice) {
            return ApiResponse::send(
                fn() => ['error' => 'Invoice not found'],
                'Invoice not found.',
                404,
                false
            );
        }

        $amount = $request->amount ?? 100.00;
        
        // Create mock payment
        $stripePayment = new StripePayment([
            'transaction_id' => 'test_txn_' . uniqid(),
            'amount' => $amount,
            'payment_method' => 'card',
            'status' => 'paid',
            'created_at' => now()
        ]);

        // Test email
        $this->sendPaymentSuccessEmail($invoice, $stripePayment, $amount);

        return ApiResponse::send(
            fn() => [
                'message' => 'Payment success email sent successfully',
                'sent_to' => 'meghavarshini@skadits.com',
                'invoice_id' => $invoice->id,
                'company_name' => $invoice->company->name ?? 'Test Company',
                'amount_paid' => $amount,
                'transaction_id' => $stripePayment->transaction_id,
                'timestamp' => now()->toDateTimeString()
            ],
            'Test email sent successfully'
        );

    } catch (\Exception $e) {
        return ApiResponse::send(
            fn() => ['error' => $e->getMessage(), 'trace' => $e->getTraceAsString()],
            'Failed to send test email: ' . $e->getMessage(),
            500,
            false
        );
    }
}

private function testWithMockData($request)
{
    $amount = $request->amount ?? 200.00;
    
    // Create mock invoice
    $invoice = new Invoice([
        'id' => 999,
        'total_amount' => $amount,
        'tax_percentage' => 10,
        'paid_amount' => $amount,
        'status' => 'paid',
        'created_date' => now(),
        'company_id' => 1
    ]);
    
    // Create mock company relationship
    $invoice->setRelation('company', (object)[
        'name' => 'Test Company Inc.',
        'email' => 'test@company.com'
    ]);

    // Create mock payment
    $stripePayment = new StripePayment([
        'transaction_id' => 'mock_txn_' . uniqid(),
        'amount' => $amount,
        'payment_method' => 'card',
        'status' => 'paid'
    ]);

    // Test email
    $this->sendPaymentSuccessEmail($invoice, $stripePayment, $amount);

    return ApiResponse::send(
        fn() => [
            'message' => 'Mock payment email sent successfully',
            'sent_to' => 'meghavarshini@skadits.com',
            'company_name' => 'Test Company Inc.',
            'amount_paid' => $amount,
            'transaction_id' => $stripePayment->transaction_id,
            'note' => 'This was a test with mock data'
        ],
        'Mock test email sent successfully'
    );
}

/** ✅ TEST ENDPOINT: Get payment details for verification */
public function getPaymentVerification($invoiceId)
{
    return ApiResponse::send(function () use ($invoiceId) {
        $invoice = Invoice::find($invoiceId);
        if (!$invoice) {
            throw new \Exception('Invoice not found');
        }

        $stripePayments = StripePayment::where('invoice_id', $invoiceId)
            ->orderBy('created_at', 'desc')
            ->get();

        $totalPayments = $stripePayments->where('status', 'paid')->sum('amount');
        
        $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
        $totalAmount = $invoice->total_amount + $taxAmount;
        $remainingBalance = $totalAmount - $totalPayments;

        return [
            'invoice' => [
                'id' => $invoice->id,
                'status' => $invoice->status,
                'total_amount' => $invoice->total_amount,
                'tax_percentage' => $invoice->tax_percentage,
                'tax_amount' => $taxAmount,
                'total_invoice_amount' => $totalAmount,
                'paid_amount' => $invoice->paid_amount,
                'payment_date' => $invoice->payment_date,
                'payment_method' => $invoice->payment_method,
            ],
            'stripe_payments' => $stripePayments,
            'summary' => [
                'total_payments' => $totalPayments,
                'remaining_balance' => $remainingBalance,
                'is_fully_paid' => $remainingBalance <= 0,
                'payment_count' => $stripePayments->count()
            ]
        ];
    });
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

        // Send email
        Mail::to('meghavarshini@skadits.com')
            ->bcc('test@gmail.com')
            ->send($invoiceMail);

        Log::info("✅ Invoice email sent for invoice ID: {$invoice->id}");
        Log::info("💳 Stripe payment link in email: " . ($stripePaymentLink ? '✅ INCLUDED' : '❌ NOT INCLUDED'));

    } catch (\Exception $e) {
        Log::error("❌ Failed to send invoice email for invoice ID: {$invoice->id}. Error: " . $e->getMessage());
        throw $e;
    }
}
/** ✅ TEST ENDPOINT: Test payment success with StripePayment creation for specific invoice */
public function testPaymentSuccess(Request $request, $invoiceId)
{
    try {
        DB::beginTransaction();

        Log::info("🎯 TEST Payment Success Endpoint Triggered for invoice: " . $invoiceId);

        // Get the specific invoice for testing
        $invoice = Invoice::with('company')->find($invoiceId);
        
        if (!$invoice) {
            return response()->json([
                'success' => false,
                'message' => 'Invoice not found for ID: ' . $invoiceId
            ], 404);
        }

        Log::info("✅ Invoice found:", [
            'invoice_id' => $invoice->id,
            'company_id' => $invoice->company_id,
            'current_status' => $invoice->status,
            'total_amount' => $invoice->total_amount,
            'paid_amount' => $invoice->paid_amount
        ]);

        // Create test data
        $sessionId = 'cs_test_' . uniqid();
        $paymentIntentId = 'pi_' . uniqid();
        $amount = $request->amount ?? 100.00;

        Log::info("📝 Creating test payment for invoice:", [
            'invoice_id' => $invoice->id,
            'session_id' => $sessionId,
            'amount' => $amount
        ]);

        // 1. Create StripeLog
        $stripeLog = StripeLog::create([
            'invoice_id' => $invoice->id,
            'stripe_session_id' => $sessionId,
            'status' => 'pending',
            'request_payload' => ['test' => true],
            'response_payload' => null,
        ]);

        Log::info("✅ StripeLog created", ['log_id' => $stripeLog->id]);

        // 2. Create StripePayment record
        $stripePaymentData = [
            'invoice_id' => $invoice->id,
            'company_id' => $invoice->company_id,
            'amount' => $amount,
            'payment_method' => 'card',
            'payment_date' => now(),
            'transaction_id' => $paymentIntentId,
            'status' => 'paid',
            'notes' => 'TEST PAYMENT - Manual test via API for Invoice ID: ' . $invoice->id,
            'stripe_session_id' => $sessionId,
            'created_at' => now(),
            'updated_at' => now(),
        ];

        Log::info("📝 Creating StripePayment with data:", $stripePaymentData);

        $stripePayment = StripePayment::create($stripePaymentData);

        Log::info("✅ StripePayment CREATED", [
            'payment_id' => $stripePayment->id,
            'amount' => $stripePayment->amount,
            'status' => $stripePayment->status,
            'invoice_id' => $stripePayment->invoice_id
        ]);

        // 3. Update invoice with payment details
        $previousPaidAmount = $invoice->paid_amount ?? 0;
        $newPaidAmount = $previousPaidAmount + $amount;
        
        $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
        $totalAmount = $invoice->total_amount + $taxAmount;
        
        // Determine invoice status
        if ($newPaidAmount >= $totalAmount) {
            $invoiceStatus = 'paid';
        } elseif ($newPaidAmount > 0) {
            $invoiceStatus = 'partially_paid';
        } else {
            $invoiceStatus = 'unpaid';
        }

        $invoice->update([
            'status' => $invoiceStatus,
            'payment_date' => $invoiceStatus === 'paid' ? now() : null,
            'paid_amount' => $newPaidAmount,
            'payment_method' => 'card',
        ]);

        Log::info("✅ Invoice updated", [
            'new_status' => $invoiceStatus,
            'previous_paid_amount' => $previousPaidAmount,
            'new_paid_amount' => $newPaidAmount,
            'total_amount' => $totalAmount
        ]);

        // 4. Update StripeLog
        $stripeLog->update([
            'status' => $invoiceStatus,
            'response_payload' => [
                'test' => true,
                'session_id' => $sessionId,
                'payment_intent' => ['id' => $paymentIntentId],
                'payment_status' => 'succeeded',
                'stripe_payment_id' => $stripePayment->id,
                'invoice_id' => $invoice->id
            ],
        ]);

        Log::info("✅ StripeLog updated", ['new_status' => $invoiceStatus]);

        DB::commit();

        Log::info("🎉 Test payment processing completed successfully for invoice: " . $invoice->id);

        // 5. Test email
        $emailSent = false;
        $emailError = null;
        try {
            $this->sendPaymentSuccessEmail($invoice, $stripePayment, $amount);
            Log::info('✅ Payment success email sent for invoice #' . $invoice->id);
            $emailSent = true;
        } catch (\Exception $e) {
            $emailError = $e->getMessage();
            Log::error('❌ Failed to send payment success email: ' . $emailError);
        }

        return response()->json([
            'success' => true,
            'message' => 'Test payment processed successfully for invoice #' . $invoice->id,
            'stripe_payment_created' => true,
            'stripe_payment_id' => $stripePayment->id,
            'email_sent' => $emailSent,
            'email_error' => $emailError,
            'data' => [
                'invoice' => [
                    'id' => $invoice->id,
                    'invoice_number' => $invoice->invoice_number,
                    'previous_status' => $invoice->getOriginal('status'),
                    'new_status' => $invoiceStatus,
                    'total_amount' => $invoice->total_amount,
                    'previous_paid_amount' => $previousPaidAmount,
                    'new_paid_amount' => $newPaidAmount,
                ],
                'payment' => [
                    'session_id' => $sessionId,
                    'payment_id' => $stripePayment->id,
                    'amount_paid' => $amount,
                    'transaction_id' => $stripePayment->transaction_id,
                    'stripe_payment_record' => [
                        'id' => $stripePayment->id,
                        'invoice_id' => $stripePayment->invoice_id,
                        'company_id' => $stripePayment->company_id,
                        'amount' => $stripePayment->amount,
                        'status' => $stripePayment->status,
                        'transaction_id' => $stripePayment->transaction_id,
                        'payment_method' => $stripePayment->payment_method,
                        'notes' => $stripePayment->notes
                    ]
                ]
            ]
        ]);

    } catch (\Exception $e) {
        DB::rollBack();
        
        Log::error('❌ Test payment processing error for invoice ' . $invoiceId . ': ' . $e->getMessage());
        Log::error('Stack trace: ' . $e->getTraceAsString());
        
        return response()->json([
            'success' => false,
            'message' => 'Test failed for invoice #' . $invoiceId,
            'error' => $e->getMessage(),
            'invoice_id' => $invoiceId
        ], 500);
    }
}

/**
 * Get invoice details for display
 */
public function fetchInvoiceDetails(Request $request)
{
    try {
        $invoiceDetails = $this->billingService->fetchInvoiceDetails($request);
       
        return response()->json($invoiceDetails);
       
    } catch (\Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch invoice details',
            'error' => $e->getMessage()
        ], 500);
    }
}

public function stopInvoice(Billing $billing)
    {
        try {
            $billing->update([
                'stop_generating_invoice' => 1
            ]);
 
            return response()->json([
                'success' => true,
                'message' => 'Invoice generation stopped successfully',
                'data' => $billing->fresh()
            ]);
 
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to stop invoice generation'
            ], 500);
        }
    }
 
 
    public function resumeInvoice(Billing $billing)
    {
        try {
            $billing->update([
                'stop_generating_invoice' => 0
            ]);
 
            return response()->json([
                'success' => true,
                'message' => 'Invoice generation resumed successfully',
                'data' => $billing->fresh()
            ]);
 
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to resume invoice generation'
            ], 500);
        }
    }

}

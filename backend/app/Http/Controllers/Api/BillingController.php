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

/** ✅ Handle Stripe success - Store payment and update invoice */
/** ✅ Handle Stripe success - Store payment and update invoice */
public function handlePaymentSuccess(Request $request)
{
    $sessionId = $request->get('session_id');
    
    if (!$sessionId) {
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
            throw new \Exception('Payment session not found');
        }

        $invoice = Invoice::with('company')->find($log->invoice_id);
        if (!$invoice) {
            throw new \Exception('Invoice not found');
        }

        // 3. Check payment status - FIXED: Use 'succeeded' for Stripe status
        $paymentStatus = $paymentIntent->status;
        
        // 4. Create StripePayment record regardless of status (success or failure)
        $stripePayment = StripePayment::create([
            'invoice_id' => $invoice->id,
            'company_id' => $invoice->company_id,
            'amount' => $session->amount_total / 100, // Convert from cents to dollars
            'payment_method' => 'card',
            'payment_date' => now(),
            'transaction_id' => $paymentIntent->id, // ✅ Always store transaction ID
            'status' => $paymentStatus === 'succeeded' ? 'paid' : 'failed', // Set status based on payment result
            'notes' => $paymentStatus === 'succeeded' 
                ? 'Paid via Stripe Checkout - Session: ' . $sessionId
                : 'Payment failed - Status: ' . $paymentStatus . ' - Session: ' . $sessionId,
        ]);

        $invoiceStatus = null;
        $newPaymentAmount = 0;
        $newPaidAmount = 0;

        // 5. Only update invoice if payment succeeded - FIXED: Use 'succeeded' for Stripe
        if ($paymentStatus === 'succeeded') {
            $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
            $totalAmount = $invoice->total_amount + $taxAmount;
            $previousPaidAmount = $invoice->paid_amount ?? 0;
            $newPaymentAmount = $session->amount_total / 100;

            // Update invoice to paid status if not already paid
            if ($invoice) {
                $newPaidAmount = $previousPaidAmount + $newPaymentAmount;
                
                // Determine invoice status - FIXED: Use 'paid' for invoice status
                if ($newPaidAmount >= $totalAmount) {
                    $invoiceStatus = 'paid';
                } elseif ($newPaidAmount > 0) {
                    $invoiceStatus = 'partially_paid';
                } else {
                    $invoiceStatus = 'unpaid';
                }
                
                // Update invoice
                $invoice->update([
                    'status' => $invoiceStatus,
                    'payment_date' => $invoiceStatus === 'paid' ? now() : null,
                    'paid_amount' => $newPaidAmount,
                    'payment_method' => 'card',
                ]);
            }

            // Create invoice payment record if the model exists
            if (class_exists('App\Models\InvoicePayment')) {
                \App\Models\InvoicePayment::create([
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

        // 6. Update StripeLog status (always update regardless of payment status)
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

        // 7. ✅ Send success email if payment succeeded - FIXED: Use 'succeeded' for Stripe
        if ($paymentStatus === 'succeeded') {
            try {
                $this->sendPaymentSuccessEmail($invoice, $stripePayment, $newPaymentAmount);
                \Log::info('✅ Payment success email sent for invoice #' . $invoice->id);
            } catch (\Exception $emailException) {
                \Log::error('❌ Failed to send payment success email: ' . $emailException->getMessage());
            }
        }

        // 8. Redirect based on payment status
        if ($paymentStatus === 'succeeded') {
            $frontendUrl = config('app.frontend_url') . '/payment-success?' . http_build_query([
                'invoice_id' => $invoice->id,
                'session_id' => $sessionId,
                'payment_id' => $stripePayment->id,
                'status' => $invoiceStatus ?? $invoice->status,
                'amount_paid' => $newPaymentAmount,
                'total_paid' => $newPaidAmount,
                'payment_status' => 'paid' // FIXED: Use 'paid' for frontend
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

    } catch (\Exception $e) {
        DB::rollBack();
        
        \Log::error('Stripe payment processing error: ' . $e->getMessage());
        
        try {
            if (isset($sessionId)) {
                StripeLog::where('stripe_session_id', $sessionId)->update(['status' => 'failed']);
            }
        } catch (\Exception $logException) {
            \Log::error('Failed to update StripeLog: ' . $logException->getMessage());
        }
        
        $errorUrl = config('app.frontend_url') . '/payment/error?message=' . urlencode('Payment processing failed: ' . $e->getMessage());
        return redirect()->away($errorUrl);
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

        \Log::info('Payment success email sent to: meghavarshini@skadits.com');

    } catch (\Exception $e) {
        \Log::error('Error sending payment success email: ' . $e->getMessage());
        throw $e; // Re-throw to be handled by caller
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

public function testPaymentSuccess(Request $request, $invoiceId)
{
    try {
        DB::beginTransaction();

        $invoice = Invoice::with('company')->find($invoiceId);
        if (!$invoice) {
            return ApiResponse::send(
                fn() => ['error' => 'Invoice not found'],
                'Invoice not found.',
                404,
                false
            );
        }

        // Get test amount from request or use a default
        $testAmount = $request->amount ?? ($invoice->total_amount * 0.5);

        // Calculate amounts with proper precision
        $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
        $totalAmount = round($invoice->total_amount + $taxAmount, 2);
        $previousPaidAmount = $invoice->paid_amount ?? 0;
        $newPaymentAmount = round($testAmount, 2);

        // Create StripePayment record
        $stripePayment = StripePayment::create([
            'invoice_id' => $invoice->id,
            'company_id' => $invoice->company_id,
            'amount' => $newPaymentAmount,
            'payment_method' => 'card',
            'payment_date' => now(),
            'transaction_id' => 'test_txn_' . uniqid(),
            'status' => 'paid',
            'notes' => 'Test payment via API',
        ]);

        // Update invoice payment details
        $newPaidAmount = round($previousPaidAmount + $newPaymentAmount, 2);
        
        // Determine invoice status
        $remainingBalance = round($totalAmount - $newPaidAmount, 2);
        
        if ($remainingBalance <= 0.01) {
            $invoiceStatus = 'paid';
        } elseif ($newPaidAmount > 0) {
            $invoiceStatus = 'partially_paid';
        } else {
            $invoiceStatus = 'unpaid';
        }
        
        // Update invoice
        $updateData = [
            'status' => $invoiceStatus,
            'paid_amount' => $newPaidAmount,
            'payment_method' => 'card',
        ];
        
        if ($invoiceStatus === 'paid') {
            $updateData['payment_date'] = now();
        }

        $invoice->update($updateData);

        // Create test StripeLog entry
        $stripeLog = StripeLog::create([
            'invoice_id' => $invoice->id,
            'stripe_session_id' => 'test_session_' . uniqid(),
            'status' => $invoiceStatus,
            'request_payload' => ['test_mode' => true],
            'response_payload' => [
                'test_payment' => true,
                'amount_paid' => $newPaymentAmount,
                'invoice_status' => $invoiceStatus
            ],
        ]);

        DB::commit();

        // ✅ SEND PAYMENT SUCCESS EMAIL
        $emailSent = false;
        $emailError = null;
        
        try {
            $this->sendPaymentSuccessEmail($invoice, $stripePayment, $newPaymentAmount);
            $emailSent = true;
            \Log::info('✅ Test payment success email sent to: meghavarshini@skadits.com');
        } catch (\Exception $emailException) {
            $emailError = $emailException->getMessage();
            \Log::error('❌ Failed to send test payment email: ' . $emailError);
        }

        // Refresh to get actual data
        $invoice->refresh();

        return ApiResponse::send(
            fn() => [
                'message' => 'Test payment processed successfully',
                'payment_id' => $stripePayment->id,
                'invoice_id' => $invoice->id,
                'invoice_status' => $invoice->status,
                'amount_paid' => $newPaymentAmount,
                'total_paid' => $invoice->paid_amount,
                'total_amount' => $totalAmount,
                'remaining_balance' => $remainingBalance,
                'stripe_log_id' => $stripeLog->id,
                'email_sent' => $emailSent,
                'email_error' => $emailError,
                'sent_to' => 'meghavarshini@skadits.com',
                'debug' => [
                    'calculated_total' => $totalAmount,
                    'calculated_paid' => $newPaidAmount,
                    'actual_paid' => $invoice->paid_amount,
                    'balance_check' => $remainingBalance
                ]
            ],
            $emailSent ? 'Test payment completed successfully - Email sent!' : 'Test payment completed but email failed'
        );

    } catch (\Exception $e) {
        DB::rollBack();
        return ApiResponse::send(
            fn() => ['error' => $e->getMessage()],
            'Test payment failed: ' . $e->getMessage(),
            500,
            false
        );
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
}
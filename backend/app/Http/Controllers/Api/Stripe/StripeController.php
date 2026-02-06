<?php

namespace App\Http\Controllers\Api\Stripe;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Stripe\StripeClient;

class StripeController extends Controller
{
    /**
     * Return publishable key for React
     */
    public function config()
    {
        return response()->json([
            'publishable_key' => config('services.stripe.key')
        ]);
    }

    /**
     * Confirm PaymentIntent (after payment method is attached)
     */
    public function confirmPayment(Request $request)
    {
        $validated = $request->validate([
            'payment_intent_id' => 'required|string',
            'payment_method_id' => 'nullable|string',
        ]);

        $secretKey = config('services.stripe.secret');

        if (!$secretKey) {
            return response()->json([
                'message' => 'Stripe secret key is not configured'
            ], 500);
        }

        $stripe = new StripeClient($secretKey);

        // Debug: Log the validated data
        Log::info('Stripe confirmPayment input', [
            'payment_intent_id' => $validated['payment_intent_id'],
            'payment_intent_id_type' => gettype($validated['payment_intent_id']),
            'payment_method_id' => $validated['payment_method_id'] ?? null,
            'payment_method_id_type' => gettype($validated['payment_method_id'] ?? null),
        ]);

        // Ensure we have clean string values
        $paymentIntentId = is_array($validated['payment_intent_id']) ? json_encode($validated['payment_intent_id']) : (string) $validated['payment_intent_id'];
        $paymentMethodId = !empty($validated['payment_method_id']) ?
            (is_array($validated['payment_method_id']) ? json_encode($validated['payment_method_id']) : (string) $validated['payment_method_id'])
            : null;

        $params = [
            'payment_intent' => $paymentIntentId,
        ];

        if ($paymentMethodId) {
            $params['payment_method'] = $paymentMethodId;
        }

        Log::info('Stripe confirmPayment params', $params);

        try {
            $intent = $stripe->paymentIntents->confirm($params);

            return response()->json([
                'success' => true,
                'payment_intent_id' => $intent->id,
                'status' => $intent->status,
                'client_secret' => $intent->client_secret,
                'requires_action' => $intent->status === 'requires_action',
            ]);
        } catch (\Exception $e) {
            Log::error('Stripe confirm payment failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Stripe error',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get PaymentIntent Details
     */
    public function getPaymentIntentDetails(Request $request)
    {
        $validated = $request->validate([
            'payment_intent_id' => 'required|string',
        ]);

        $secretKey = config('services.stripe.secret');

        if (!$secretKey) {
            return response()->json([
                'message' => 'Stripe secret key is not configured'
            ], 500);
        }

        $stripe = new StripeClient($secretKey);

        try {
            $intent = $stripe->paymentIntents->retrieve((string) $validated['payment_intent_id']);

            return response()->json([
                'success' => true,
                'payment_intent' => [
                    'id' => $intent->id,
                    'amount' => $intent->amount,
                    'currency' => $intent->currency,
                    'status' => $intent->status,
                    'payment_method' => $intent->payment_method,
                    'created' => $intent->created,
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to retrieve PaymentIntent', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Stripe error',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Create PaymentIntent with card details (direct card payment)
     */
    public function createPaymentIntent(Request $request)
    {
        // Validate request
        $validated = $request->validate([
            'amount' => 'required|numeric|min:0.5',
            'currency' => 'nullable|string|size:3',
            'description' => 'nullable|string',
            'metadata' => 'nullable|array',
            'customer_id' => 'nullable|string',
            'payment_method_id' => 'nullable|string', // From Stripe Elements (recommended)
            'auto_capture' => 'nullable|boolean',
        ]);

        $secretKey = config('services.stripe.secret');

        if (!$secretKey) {
            return response()->json([
                'message' => 'Stripe secret key is not configured'
            ], 500);
        }

        $stripe = new StripeClient($secretKey);

        // Convert dollars to cents
        $amountInCents = (int) round($validated['amount'] * 100);

        $payload = [
            'amount' => $amountInCents,
            'currency' => strtolower($validated['currency'] ?? 'usd'),
            'description' => $validated['description'] ?? 'Payment',
        ];

        // Manual capture option
        if (isset($validated['auto_capture']) && $validated['auto_capture'] === false) {
            $payload['capture_method'] = 'manual';
        }

        // Enable automatic payment methods
        $payload['automatic_payment_methods'] = ['enabled' => true];

        if (!empty($validated['metadata']) && is_array($validated['metadata'])) {
            $payload['metadata'] = $validated['metadata'];
        }

        if (!empty($validated['customer_id'])) {
            $payload['customer'] = $validated['customer_id'];
        }

        // Use payment method from Stripe Elements
        if (!empty($validated['payment_method_id'])) {
            $payload['payment_method'] = $validated['payment_method_id'];
            $payload['confirm'] = true;
        }

        try {
            $intent = $stripe->paymentIntents->create($payload);

            return response()->json([
                'success' => true,
                'payment_intent_id' => $intent->id,
                'client_secret' => $intent->client_secret,
                'status' => $intent->status,
                'requires_action' => $intent->status === 'requires_action',
            ]);
        } catch (\Exception $e) {
            Log::error('Stripe PaymentIntent create failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Stripe error',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Create Refund
     */
    public function createRefund(Request $request)
    {
        // Validate request
        $validated = $request->validate([
            'payment_intent' => 'required|string',
            'amount' => 'nullable|integer|min:1',
            'reason' => 'nullable|string',
        ]);

        $secretKey = config('services.stripe.secret');

        if (!$secretKey) {
            return response()->json([
                'message' => 'Stripe secret key is not configured'
            ], 500);
        }

        $stripe = new StripeClient($secretKey);

        $payload = [
            'payment_intent' => $validated['payment_intent'],
        ];

        if (!empty($validated['amount'])) {
            $payload['amount'] = $validated['amount'];
        }

        if (!empty($validated['reason'])) {
            $payload['reason'] = $validated['reason'];
        }

        try {
            $refund = $stripe->refunds->create($payload);

            return response()->json([
                'success' => true,
                'refund' => $refund,
            ]);
        } catch (\Exception $e) {
            Log::error('Stripe refund failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Stripe error',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Create Customer
     */
    public function createCustomer(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'name' => 'nullable|string',
            'phone' => 'nullable|string',
            'metadata' => 'nullable|array',
        ]);

        $secretKey = config('services.stripe.secret');

        if (!$secretKey) {
            return response()->json([
                'message' => 'Stripe secret key is not configured'
            ], 500);
        }

        $stripe = new StripeClient($secretKey);

        $payload = [
            'email' => $validated['email'],
        ];

        if (!empty($validated['name'])) {
            $payload['name'] = $validated['name'];
        }

        if (!empty($validated['phone'])) {
            $payload['phone'] = $validated['phone'];
        }

        if (!empty($validated['metadata'])) {
            $payload['metadata'] = $validated['metadata'];
        }

        try {
            $customer = $stripe->customers->create($payload);

            return response()->json([
                'success' => true,
                'customer_id' => $customer->id,
                'customer' => $customer,
            ]);
        } catch (\Exception $e) {
            Log::error('Stripe customer create failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Stripe error',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Create Checkout Session (for redirecting to Stripe)
     */
    public function createCheckoutSession(Request $request)
    {
        $validated = $request->validate([
            'amount' => 'required|numeric|min:0.5',
            'currency' => 'nullable|string|size:3',
            'description' => 'nullable|string',
            'customer_id' => 'nullable|string',
            'success_url' => 'nullable|url',
            'cancel_url' => 'nullable|url',
            'metadata' => 'nullable|array',
            'auto_capture' => 'nullable|boolean', // Set to false for manual capture
        ]);

        $secretKey = config('services.stripe.secret');

        if (!$secretKey) {
            return response()->json([
                'message' => 'Stripe secret key is not configured'
            ], 500);
        }

        $stripe = new StripeClient($secretKey);

        // Convert dollars to cents (Stripe expects amount in smallest currency unit)
        $amountInCents = (int) round($validated['amount'] * 100);

        $payload = [
            'line_items' => [
                [
                    'price_data' => [
                        'currency' => strtolower($validated['currency'] ?? 'usd'),
                        'product_data' => [
                            'name' => $validated['description'] ?? 'Payment',
                        ],
                        'unit_amount' => $amountInCents,
                    ],
                    'quantity' => 1,
                ],
            ],
            'mode' => 'payment',
            'success_url' => $validated['success_url'] ?? url('api/v1/stripe/payment/success'),
            'cancel_url' => $validated['cancel_url'] ?? url('api/v1/stripe/payment/cancel'),
        ];

        // Manual capture (no auto pay)
        if (isset($validated['auto_capture']) && $validated['auto_capture'] === false) {
            $payload['payment_intent_data'] = [
                'capture_method' => 'manual',
            ];
        }

        if (!empty($validated['customer_id'])) {
            $payload['customer'] = $validated['customer_id'];
        }

        if (!empty($validated['metadata'])) {
            $payload['metadata'] = $validated['metadata'];
        }

        try {
            $session = $stripe->checkout->sessions->create($payload);

            return response()->json([
                'success' => true,
                'session_id' => $session->id,
                'url' => $session->url,
            ]);
        } catch (\Exception $e) {
            Log::error('Stripe checkout session failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Stripe error',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Payment Success - called after successful Stripe checkout
     */
    public function paymentSuccess(Request $request)
    {
        $sessionId = $request->get('session_id');

        // If session_id is provided, retrieve session details from Stripe
        $sessionData = null;
        if ($sessionId) {
            $secretKey = config('services.stripe.secret');
            if ($secretKey) {
                try {
                    $stripe = new StripeClient($secretKey);
                    $session = $stripe->checkout->sessions->retrieve($sessionId);
                    $sessionData = [
                        'id' => $session->id,
                        'payment_status' => $session->payment_status,
                        'customer_email' => $session->customer_details->email ?? null,
                        'amount_total' => $session->amount_total,
                        'currency' => $session->currency,
                    ];
                } catch (\Exception $e) {
                    Log::error('Failed to retrieve Stripe session', ['error' => $e->getMessage()]);
                }
            }
        }

        Log::info('Stripe payment success', ['session_id' => $sessionId]);

        return response()->json([
            'success' => true,
            'message' => 'Payment completed successfully',
            'session_id' => $sessionId,
            'session' => $sessionData,
        ]);
    }

    /**
     * Payment Cancel - called after cancelled Stripe checkout
     */
    public function paymentCancel(Request $request)
    {
        $sessionId = $request->get('session_id');

        Log::info('Stripe payment cancelled', ['session_id' => $sessionId]);

        return response()->json([
            'success' => false,
            'message' => 'Payment was cancelled',
            'session_id' => $sessionId,
        ]);
    }

    /**
     * Capture Payment - for manual capture payments
     * Call this after payment has been authorized (when auto_capture=false)
     */
    public function capturePayment(Request $request)
    {
        $validated = $request->validate([
            'payment_intent_id' => 'required|string',
            'amount' => 'nullable|integer|min:1', // Optional: capture less than authorized
        ]);

        $secretKey = config('services.stripe.secret');

        if (!$secretKey) {
            return response()->json([
                'message' => 'Stripe secret key is not configured'
            ], 500);
        }

        $stripe = new StripeClient($secretKey);

        $payload = [];
        if (!empty($validated['amount'])) {
            $payload['amount_to_capture'] = $validated['amount'];
        }

        try {
            $paymentIntent = $stripe->paymentIntents->capture(
                $validated['payment_intent_id'],
                $payload
            );

            return response()->json([
                'success' => true,
                'payment_intent_id' => $paymentIntent->id,
                'status' => $paymentIntent->status,
                'amount_captured' => $paymentIntent->amount_received,
            ]);
        } catch (\Exception $e) {
            Log::error('Stripe capture failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Stripe error',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Cancel Payment - cancel an authorized payment (void)
     */
    public function cancelPayment(Request $request)
    {
        $validated = $request->validate([
            'payment_intent_id' => 'required|string',
        ]);

        $secretKey = config('services.stripe.secret');

        if (!$secretKey) {
            return response()->json([
                'message' => 'Stripe secret key is not configured'
            ], 500);
        }

        $stripe = new StripeClient($secretKey);

        try {
            $paymentIntent = $stripe->paymentIntents->cancel($validated['payment_intent_id']);

            return response()->json([
                'success' => true,
                'payment_intent_id' => $paymentIntent->id,
                'status' => $paymentIntent->status,
            ]);
        } catch (\Exception $e) {
            Log::error('Stripe cancel failed', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Stripe error',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get Checkout Session Details - retrieve session info by ID
     */
    public function getSessionDetails(Request $request)
    {
        $validated = $request->validate([
            'session_id' => 'required|string',
        ]);

        $secretKey = config('services.stripe.secret');

        if (!$secretKey) {
            return response()->json([
                'message' => 'Stripe secret key is not configured'
            ], 500);
        }

        $stripe = new StripeClient($secretKey);

        try {
            $session = $stripe->checkout->sessions->retrieve($validated['session_id']);

            return response()->json([
                'success' => true,
                'session' => [
                    'id' => $session->id,
                    'status' => $session->status,
                    'payment_status' => $session->payment_status,
                    'customer_email' => $session->customer_details->email ?? null,
                    'customer_name' => $session->customer_details->name ?? null,
                    'amount_total' => $session->amount_total,
                    'amount_subtotal' => $session->amount_subtotal,
                    'currency' => $session->currency,
                    'description' => $session->description,
                    'metadata' => $session->metadata,
                    'created' => $session->created,
                    'expires_at' => $session->expires_at,
                    'url' => $session->url,
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to retrieve Stripe session', [
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Stripe error',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}

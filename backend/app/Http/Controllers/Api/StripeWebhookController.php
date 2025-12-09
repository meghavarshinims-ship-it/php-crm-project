<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\Invoice;
use App\Models\StripeLog;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Stripe\Webhook;
use Stripe\Exception\SignatureVerificationException;

class StripeWebhookController extends Controller
{
    /**
     * Handle Stripe webhook events
     */
    public function handleWebhook(Request $request): JsonResponse
    {
        $payload = $request->getContent();
        $sigHeader = $request->header('Stripe-Signature');
        $endpointSecret = config('services.stripe.webhook_secret');

        try {
            $event = Webhook::constructEvent(
                $payload,
                $sigHeader,
                $endpointSecret
            );
        } catch (\UnexpectedValueException $e) {
            Log::error('Stripe webhook: Invalid payload', ['error' => $e->getMessage()]);
            return response()->json(['error' => 'Invalid payload'], 400);
        } catch (SignatureVerificationException $e) {
            Log::error('Stripe webhook: Invalid signature', ['error' => $e->getMessage()]);
            return response()->json(['error' => 'Invalid signature'], 400);
        }

        // Handle the event
        $accountId = $event->account ?? null; // For Connect accounts
        
        if ($accountId) {
            // Find company by Stripe account ID
            $company = Company::where('stripe_account_id', $accountId)->first();
            
            if (!$company) {
                Log::warning('Stripe webhook: Company not found for account', ['account_id' => $accountId]);
                return response()->json(['error' => 'Company not found'], 404);
            }

            // Process event based on type
            switch ($event->type) {
                case 'checkout.session.completed':
                    $this->handleCheckoutSessionCompleted($event->data->object, $company);
                    break;
                
                case 'payment_intent.succeeded':
                    $this->handlePaymentSucceeded($event->data->object, $company);
                    break;
                
                case 'payment_intent.payment_failed':
                    $this->handlePaymentFailed($event->data->object, $company);
                    break;
                
                case 'invoice.payment_succeeded':
                    $this->handleInvoicePaymentSucceeded($event->data->object, $company);
                    break;
                
                case 'invoice.payment_failed':
                    $this->handleInvoicePaymentFailed($event->data->object, $company);
                    break;
                
                default:
                    Log::info('Stripe webhook: Unhandled event type', [
                        'type' => $event->type,
                        'account_id' => $accountId
                    ]);
            }
        } else {
            // Handle platform-level events (not from Connect accounts)
            Log::info('Stripe webhook: Platform-level event received', [
                'type' => $event->type
            ]);
        }

        return response()->json(['received' => true]);
    }

    private function handleCheckoutSessionCompleted($session, $company): void
    {
        Log::info('Stripe checkout session completed', [
            'session_id' => $session->id,
            'company_id' => $company->id
        ]);

        // Update StripeLog
        $stripeLog = StripeLog::where('stripe_session_id', $session->id)->first();
        if ($stripeLog) {
            $stripeLog->update(['status' => 'paid']);
        }

        // Update invoice if metadata contains invoice_id
        if (isset($session->metadata->invoice_id)) {
            $invoice = Invoice::find($session->metadata->invoice_id);
            if ($invoice) {
                $taxAmount = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
                $totalAmount = $invoice->total_amount + $taxAmount;
                $paidAmount = $invoice->paid_amount ?? 0;
                $sessionAmount = ($session->amount_total ?? 0) / 100;
                $newPaidAmount = $paidAmount + $sessionAmount;

                $invoice->update([
                    'paid_amount' => $newPaidAmount,
                    'payment_date' => now(),
                    'payment_method' => 'card',
                    'status' => $newPaidAmount >= $totalAmount ? 'paid' : 'partially_paid',
                ]);
            }
        }
    }

    private function handlePaymentSucceeded($paymentIntent, $company): void
    {
        Log::info('Stripe payment succeeded', [
            'payment_intent_id' => $paymentIntent->id,
            'company_id' => $company->id
        ]);
    }

    private function handlePaymentFailed($paymentIntent, $company): void
    {
        Log::warning('Stripe payment failed', [
            'payment_intent_id' => $paymentIntent->id,
            'company_id' => $company->id,
            'error' => $paymentIntent->last_payment_error ?? null
        ]);
    }

    private function handleInvoicePaymentSucceeded($invoice, $company): void
    {
        Log::info('Stripe invoice payment succeeded', [
            'stripe_invoice_id' => $invoice->id,
            'company_id' => $company->id
        ]);
    }

    private function handleInvoicePaymentFailed($invoice, $company): void
    {
        Log::warning('Stripe invoice payment failed', [
            'stripe_invoice_id' => $invoice->id,
            'company_id' => $company->id
        ]);
    }
}


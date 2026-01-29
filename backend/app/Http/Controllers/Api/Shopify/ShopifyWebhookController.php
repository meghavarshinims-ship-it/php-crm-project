<?php

namespace App\Http\Controllers\Api\Shopify;

use App\Http\Controllers\Controller;
use App\Services\ShopifyWebhookService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ShopifyWebhookController extends Controller
{
    protected $webhookService;

    public function __construct(ShopifyWebhookService $webhookService)
    {
        $this->webhookService = $webhookService;
    }

    /**
     * Handle incoming Shopify webhooks
     */
    public function handle(Request $request)
    {
        // Verify webhook authenticity
        if (!$this->verifyWebhook($request)) {
            Log::warning('Invalid Shopify webhook signature', [
                'headers' => $request->headers->all(),
                'ip' => $request->ip()
            ]);
            return response()->json(['error' => 'Invalid signature'], 401);
        }

        $topic = $request->header('X-Shopify-Topic');
        $shopDomain = $request->header('X-Shopify-Shop-Domain');
        $webhookData = $request->all();

        Log::info("Shopify Webhook Received", [
            'topic' => $topic,
            'shop' => $shopDomain,
            'data_preview' => array_intersect_key($webhookData, array_flip(['id', 'email', 'name', 'title']))
        ]);

        // Route to appropriate handler
        try {
            switch ($topic) {
                case 'customers/create':
                    return $this->handleCustomerCreate($shopDomain, $webhookData);

                case 'customers/update':
                    return $this->handleCustomerUpdate($shopDomain, $webhookData);

                case 'customers/delete':
                    return $this->handleCustomerDelete($shopDomain, $webhookData);

                case 'products/create':
                    return $this->handleProductCreate($shopDomain, $webhookData);

                case 'products/update':
                    return $this->handleProductUpdate($shopDomain, $webhookData);

                case 'products/delete':
                    return $this->handleProductDelete($shopDomain, $webhookData);

                case 'orders/create':
                    return $this->handleOrderCreate($shopDomain, $webhookData);

                case 'orders/updated':
                    return $this->handleOrderUpdate($shopDomain, $webhookData);

                case 'orders/cancelled':
                    return $this->handleOrderCancelled($shopDomain, $webhookData);

                case 'orders/paid':
                    return $this->handleOrderPaid($shopDomain, $webhookData);

                default:
                    Log::info("Unhandled webhook topic: {$topic}");
                    return response()->json(['message' => 'Webhook received'], 200);
            }
        } catch (\Exception $e) {
            Log::error("Webhook processing failed", [
                'topic' => $topic,
                'shop' => $shopDomain,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            // Return 200 to prevent Shopify from retrying
            return response()->json([
                'message' => 'Webhook received but processing failed',
                'error' => $e->getMessage()
            ], 200);
        }
    }

    /**
     * Verify webhook signature
     */
    private function verifyWebhook(Request $request)
    {
        $hmacHeader = $request->header('X-Shopify-Hmac-Sha256');

        if (!$hmacHeader) {
            return false;
        }

        $data = $request->getContent();
        $secret = config('services.shopify.secret');

        $calculatedHmac = base64_encode(hash_hmac('sha256', $data, $secret, true));

        return hash_equals($hmacHeader, $calculatedHmac);
    }

    // ==================== Customer Handlers ====================

    private function handleCustomerCreate($shopDomain, $data)
    {
        $this->webhookService->syncCustomer($shopDomain, $data);

        return response()->json(['message' => 'Customer created'], 200);
    }

    private function handleCustomerUpdate($shopDomain, $data)
    {
        $this->webhookService->syncCustomer($shopDomain, $data);

        return response()->json(['message' => 'Customer updated'], 200);
    }

    private function handleCustomerDelete($shopDomain, $data)
    {
        $this->webhookService->deleteCustomer($shopDomain, $data);

        return response()->json(['message' => 'Customer deleted'], 200);
    }

    // ==================== Product Handlers ====================

    private function handleProductCreate($shopDomain, $data)
    {
        $this->webhookService->syncProduct($shopDomain, $data);

        return response()->json(['message' => 'Product created'], 200);
    }

    private function handleProductUpdate($shopDomain, $data)
    {
        $this->webhookService->syncProduct($shopDomain, $data);

        return response()->json(['message' => 'Product updated'], 200);
    }

    private function handleProductDelete($shopDomain, $data)
    {
        $this->webhookService->deleteProduct($shopDomain, $data);

        return response()->json(['message' => 'Product deleted'], 200);
    }

    // ==================== Order Handlers ====================

    private function handleOrderCreate($shopDomain, $data)
    {
        $this->webhookService->syncOrder($shopDomain, $data);

        return response()->json(['message' => 'Order created'], 200);
    }

    private function handleOrderUpdate($shopDomain, $data)
    {
        $this->webhookService->syncOrder($shopDomain, $data);

        return response()->json(['message' => 'Order updated'], 200);
    }

    private function handleOrderCancelled($shopDomain, $data)
    {
        // Update order with cancelled status
        $this->webhookService->syncOrder($shopDomain, $data);

        return response()->json(['message' => 'Order cancelled'], 200);
    }

    private function handleOrderPaid($shopDomain, $data)
    {
        // Update order with paid status
        $this->webhookService->syncOrder($shopDomain, $data);

        return response()->json(['message' => 'Order paid'], 200);
    }
}

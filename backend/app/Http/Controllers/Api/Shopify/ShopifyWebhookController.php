<?php

namespace App\Http\Controllers\Api\Shopify;

use App\Http\Controllers\Controller;
use App\Services\ShopifyWebhookService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

use App\Models\Company;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\Integration;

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
    public function handle(Request $request, $identifier = null)
    {
        if ($identifier) {
            $company = Company::on('mysql')->where('identifier', $identifier)->first();

            if (!$company) {
                Log::error('Tenant not found in Shopify Webhook', [
                    'tenant' => $identifier
                ]);

                return response()->json(['message' => 'Tenant not found: ' . $identifier], 404);
            }

            // Configure tenant connection
            Config::set('database.connections.tenant.database', $company->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            try {
                DB::connection('tenant')->getPdo();
            } catch (\Exception $e) {
                Log::error('Failed to connect to tenant database in Shopify Webhook', [
                    'tenant' => $identifier,
                    'error' => $e->getMessage()
                ]);

                return response()->json(['message' => 'Failed to connect to tenant database'], 500);
            }
        }
        //Verify webhook authenticity
        // if (!$this->verifyWebhook($request)) {
        //     Log::warning('Invalid Shopify webhook signature', [
        //         'headers' => $request->headers->all(),
        //         'ip' => $request->ip()
        //     ]);
        //     return response()->json(['error' => 'Invalid signature'], 401);
        // }

        $topic = $request->header('X-Shopify-Topic');
        $shopDomain = $request->header('X-Shopify-Shop-Domain');
        $webhookData = $request->all();

        // Tenant Context Logic

        Log::info("Shopify Webhook Received", [
            'topic' => $topic,
            'identifier' => $identifier,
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
        $shop = Integration::getShopifyCredentials();
        $secret = $shop['api_secret'] ?? null;

        if (!$secret) {
            Log::error('Shopify API secret not found for signature verification.', [
                'tenant' => $request->attributes->get('tenant'),
                'identifier_param' => $request->route('identifier'),
                'db_connection' => Config::get('database.connections.tenant.database'),
                'shop_credentials_present' => (bool) $shop
            ]);
            return false;
        }

        $calculatedHmac = base64_encode(hash_hmac('sha256', $data, $secret, true));

        $isValid = hash_equals($hmacHeader, $calculatedHmac);

        if (!$isValid) {
            Log::warning('Shopify HMAC Mismatch Debug', [
                'received_hmac' => $hmacHeader,
                'calculated_hmac' => $calculatedHmac,
                'secret_partial' => substr($secret, 0, 5) . '...',
                'data_length' => strlen($data),
                'tenant_db' => Config::get('database.connections.tenant.database')
            ]);
        }

        return $isValid;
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

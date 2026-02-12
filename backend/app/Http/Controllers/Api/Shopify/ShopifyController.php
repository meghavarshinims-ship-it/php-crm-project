<?php

namespace App\Http\Controllers\Api\Shopify;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Services\TenantService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Config;
use App\Models\Tenant\Company;
use App\Services\ShopifyWebhookService;


class ShopifyController extends Controller
{
    protected $webhookService;
    public function __construct(ShopifyWebhookService $webhookService)
    {
        $this->webhookService = $webhookService;
    }
    /**
     * Initiate Shopify OAuth Installation
     */
    public function install(Request $request)
    {
        $shop = Integration::getShopifyCredentials();
        if (!$shop) {
            return response()->json([
                'success' => false,
                'message' => "Shop not found. Please connect your shop first."
            ], 404);
        }
        $scopes = "read_customers,write_customers,read_products,write_products,read_orders,write_orders";
        $redirect_uri = rtrim(env('APP_URL'), '/')  . '/api/v1/shopify/callback';

        $state['tenant'] =  $request->attributes->get('requestIdentifier');

        $state['employee_id'] = auth()->id();

        $state = base64_encode(json_encode($state));

        $installUrl = "https://{$shop['shop_domain']}/admin/oauth/authorize?client_id={$shop['api_key']}&scope={$scopes}&state={$state}&redirect_uri=" . urlencode($redirect_uri);

        return response()->json([
            'success' => true,
            'url' => $installUrl
        ]);
    }
    public function callback(Request $request)
    {
        $shop = $request->get('shop');
        $code = $request->get('code');
        $hmac = $request->get('hmac');

        if (!$shop || !$code || !$hmac) {
            abort(400, 'Missing parameters');
        }
        $stateData = json_decode(base64_decode($request->state), true);

        if (!$stateData || !isset($stateData['tenant']) || !isset($stateData['employee_id'])) {
            Log::error('Invalid state data in Gmail OAuth callback', [
                'state_data' => $stateData
            ]);

            return response()->json(['message' => 'Invalid state data'], 400);
        }

        $tenantIdentifier = $stateData['tenant'];
        $employeeId = $stateData['employee_id'];

        // Set tenant context
        $company = Company::on('mysql')->where('identifier', $tenantIdentifier)->first();

        if (!$company) {
            Log::error('Tenant not found in Gmail OAuth callback', [
                'tenant' => $tenantIdentifier
            ]);

            return response()->json(['message' => 'Tenant not found: ' . $tenantIdentifier], 404);
        }

        // Configure tenant connection
        Config::set('database.connections.tenant.database', $company->database_name);
        DB::purge('tenant');
        DB::reconnect('tenant');

        // Verify we can connect to tenant database
        try {
            DB::connection('tenant')->getPdo();
        } catch (\Exception $e) {
            Log::error('Failed to connect to tenant database in Gmail callback', [
                'tenant' => $tenantIdentifier,
                'error' => $e->getMessage()
            ]);

            return response()->json(['message' => 'Failed to connect to tenant database'], 500);
        }

        // Verify employee exists
        $employee = \App\Models\Tenant\Employee::on('tenant')->find($employeeId);
        if (!$employee) {
            Log::error('Employee not found in Gmail OAuth callback', [
                'employee_id' => $employeeId,
                'tenant' => $tenantIdentifier
            ]);

            return response()->json(['message' => 'Employee not found'], 404);
        }
        $params = $request->query();
        unset($params['hmac']);

        ksort($params);
        $queryString = urldecode(http_build_query($params));

        $shops = Integration::getShopifyCredentials();

        // If we don't have credentials yet, we can't verify HMAC using the secret stored in DB
        // But for this flow to work, the user MUST have saved the credentials first.
        if (!$shops) {
            abort(404, 'Shop credentials not found. Please configure Shopify first.');
        }

        $calculatedHmac = hash_hmac(
            'sha256',
            $queryString,
            $shops['api_secret']
        );

        if (!hash_equals($hmac, $calculatedHmac)) {
            abort(403, 'Invalid HMAC');
        }

        $response = Http::post(
            "https://{$shops['shop_domain']}/admin/oauth/access_token",
            [
                'client_id'     => $shops['api_key'],
                'client_secret' => $shops['api_secret'],
                'code'          => $code,
            ]
        );

        if (!$response->ok()) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to get access token'
            ], 400);
        }

        $adminToken = $response->json('access_token');

        // Fetch Shop Details (Email, Shop Owner)
        $shopResponse = Http::withHeaders([
            'X-Shopify-Access-Token' => $adminToken,
        ])->get("https://{$shops['shop_domain']}/admin/api/2024-01/shop.json");

        if (!$shopResponse->ok()) {
            Log::error('Failed to fetch shop details from Shopify', [
                'shop' => $shops['shop_domain'],
                'status' => $shopResponse->status(),
                'response' => $shopResponse->json()
            ]);
            // We can still proceed if we have the access token, but email/name will be null
            $shopData = [];
        } else {
            $shopData = $shopResponse->json('shop') ?? [];
        }

        $email = $shopData['email'] ?? null;
        $name = $shopData['name'] ?? null;
        $shopOwner = $shopData['shop_owner'] ?? null;

        // Prepare data for storage (One row per key)
        $updateData = [
            'api_key' => $shops['api_key'],
            'api_secret' => $shops['api_secret'],
            'shop_domain' => $shops['shop_domain'],
            'access_token' => $adminToken,
            'email' => $email,
            'name' => $name, // Shop Name
            'shop_owner' => $shopOwner,
            'status' => 'connected',
            'installed_at' => now(),
            'is_active' => true
        ];

        Integration::setShopifyCredentials($updateData);

        $this->autoRegisterWebhooks($shops); // Pass array
        $frontendUrl = config('app.frontend_url', 'http://localhost:3000');
        return redirect("$frontendUrl/$tenantIdentifier/details/params?integration=shopify&status=success");
    }
    /**
     * Store initial Shopify credentials
     */
    public function store(Request $request)
    {
        $request->validate([
            'api_key' => 'required|string',
            'api_secret' => 'required|string',
            'shop_domain' => 'required|string',
            'access_token' => 'nullable|string'
        ]);

        // 🔹 Validate shop domain exists
        if (!$this->validateShopDomain($request->shop_domain)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid Shopify store domain'
            ], 422);
        }

        // 🔹 Validate access token if provided
        if ($request->access_token) {
            if (!$this->validateAccessToken($request->shop_domain, $request->access_token)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid Shopify access token'
                ], 401);
            }
        }

        Integration::setShopifyCredentials([
            'api_key' => $request->api_key,
            'api_secret' => $request->api_secret,
            'shop_domain' => $request->shop_domain,
            'access_token' => $request->access_token,
            'is_active' => (bool) $request->access_token
        ]);

        return response()->json([
            'success' => true,
            'message' => $request->access_token
                ? 'Shopify credentials validated and saved.'
                : 'Credentials saved. Please proceed with OAuth installation.'
        ]);
    }
    private function validateShopDomain($shopDomain)
    {
        try {
            $response = Http::timeout(5)->get("https://{$shopDomain}");
            return $response->status() === 200;
        } catch (\Exception $e) {
            return false;
        }
    }
    private function validateAccessToken($shopDomain, $accessToken)
    {
        $response = Http::withHeaders([
            'X-Shopify-Access-Token' => $accessToken,
        ])->get("https://{$shopDomain}/admin/api/2024-01/shop.json");

        return $response->successful();
    }



    public function index()
    {
        $shop = Integration::getShopifyCredentials();
        return response()->json([
            'success' => true,
            'data' => $shop ? [$shop] : []
        ]);
    }

    /**
     * Display the specified shop.
     */
    public function show($id)
    {
        $shop = Integration::getShopifyCredentials();
        return response()->json([
            'success' => true,
            'data' => $shop
        ]);
    }

    /**
     * Remove the specified shop.
     */
    public function destroy($id)
    {
        Integration::where('provider', Integration::PROVIDER_SHOPIFY)->delete();

        return response()->json([
            'success' => true,
            'message' => 'Shop disconnected successfully'
        ]);
    }

    /**
     * Get Customers from Shopify
     */
    public function getCustomers()
    {
        $shop = Integration::getShopifyCredentials();

        if (!$shop) {
            return response()->json([
                'success' => false,
                'message' => 'Shopify not connected'
            ], 404);
        }

        $response = Http::withHeaders([
            'X-Shopify-Access-Token' => $shop['access_token'],
        ])->get("https://{$shop['shop_domain']}/admin/api/2024-01/customers.json");

        if (!$response->ok()) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch customers from Shopify',
                'error'   => $response->json()
            ], $response->status());
        }

        $customers = $response->json('customers') ?? [];

        $synced = 0;
        $failed = 0;

        foreach ($customers as $customer) {
            try {
                $this->webhookService->syncCustomer($shop['shop_domain'], $customer);
                $synced++;
            } catch (\Exception $e) {
                $failed++;

                Log::error('Shopify customer sync failed', [
                    'shop'        => $shop['shop_domain'],
                    'customer_id' => $customer['id'] ?? null,
                    'error'       => $e->getMessage(),
                ]);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Customers synced successfully',
            'total'   => count($customers),
            'synced'  => $synced,
            'failed'  => $failed,
        ]);
    }

    public function storeCustomer(Request $request)
    {
        try {
            $shop = Integration::getShopifyCredentials();

            if (!$shop) {
                return response()->json([
                    'success' => false,
                    'message' => "Shop not found. Please connect your shop first."
                ], 404);
            }
            $firstName = $request->input('first_name');
            $lastName = $request->input('last_name');
            $email = $request->input('email');
            $phone = $request->input('phone');

            if ($request->has('contact_id')) {
                $contact = \App\Models\Tenant\Contact::find($request->contact_id);
                if ($contact) {
                    $firstName = $firstName ?? $contact->first_name;
                    $lastName = $lastName ?? $contact->last_name;
                    $email = $email ?? $contact->email;
                    $phone = $phone ?? $contact->phone_no;
                }
            }

            if (!$email) {
                return response()->json([
                    'success' => false,
                    'message' => 'Email is required to create a Shopify customer.'
                ], 400);
            }

            $customerData = [
                'customer' => [
                    'first_name' => $firstName ?? 'CRM',
                    'last_name' => $lastName ?? 'Contact',
                    'email' => $email,
                    'phone' => $phone,
                    'verified_email' => true,
                    'send_email_welcome' => false,
                ]
            ];

            // Remove null values
            $customerData['customer'] = array_filter($customerData['customer']);

            $response = Http::withHeaders([
                'X-Shopify-Access-Token' => $shop['access_token'],
                'Content-Type' => 'application/json',
            ])->post("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/customers.json", $customerData);

            if ($response->successful()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Customer created in Shopify successfully',
                    'data' => $response->json('customer')
                ]);
            }

            // Log the error for the developer
            Log::error("Shopify Create Customer Failed", [
                'shop' => $shop['shop_domain'],
                'status' => $response->status(),
                'response' => $response->json(),
                'payload' => $customerData
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Shopify API Error',
                'error' => $response->json()
            ], $response->status());
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Server Error',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update Customer in Shopify
     */
    public function updateCustomer(Request $request, $customerId)
    {
        try {
            $shop = Integration::getShopifyCredentials();

            if (!$shop) {
                return response()->json(['success' => false, 'message' => "Shop not found"], 404);
            }

            $customerData = ['customer' => $request->all()];

            $response = Http::withHeaders([
                'X-Shopify-Access-Token' => $shop['access_token'],
                'Content-Type' => 'application/json',
            ])->put("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/customers/{$customerId}.json", $customerData);

            if ($response->successful()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Customer updated successfully',
                    'data' => $response->json('customer')
                ]);
            }

            return response()->json([
                'success' => false,
                'message' => 'Failed to update customer',
                'error' => $response->json()
            ], $response->status());
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => 'Server Error', 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Delete Customer from Shopify
     */
    public function deleteCustomer($customerId)
    {
        $shop = Integration::getShopifyCredentials();

        if (!$shop) {
            return response()->json(['success' => false, 'message' => "Shop not found"], 404);
        }

        $response = Http::withHeaders([
            'X-Shopify-Access-Token' => $shop['access_token'],
        ])->delete("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/customers/{$customerId}.json");

        if ($response->successful()) {
            return response()->json([
                'success' => true,
                'message' => 'Customer deleted successfully'
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'Failed to delete customer',
            'error' => $response->json()
        ], $response->status());
    }

    /**
     * Get Products from Shopify
     */
    public function getProducts()
    {
        $shop = Integration::getShopifyCredentials();

        if (!$shop) {
            return response()->json([
                'success' => false,
                'message' => 'Shopify not connected'
            ], 404);
        }

        $response = Http::withHeaders([
            'X-Shopify-Access-Token' => $shop['access_token'],
        ])->get("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/products.json");

        if ($response->ok()) {
            return response()->json([
                'success' => true,
                'data' => $response->json('products')
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch products from Shopify',
            'error' => $response->json()
        ], $response->status());
    }

    /**
     * Sync Products from Shopify to CRM
     */
    public function syncProducts()
    {
        $shop = Integration::getShopifyCredentials();

        if (!$shop) {
            return response()->json([
                'success' => false,
                'message' => 'Shopify not connected'
            ], 404);
        }

        $apiVersion = $shop['api_version'] ?? '2024-01';
        $response = Http::withHeaders([
            'X-Shopify-Access-Token' => $shop['access_token'],
        ])->get("https://{$shop['shop_domain']}/admin/api/{$apiVersion}/products.json?limit=250");

        if (!$response->ok()) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch products from Shopify',
                'error'   => $response->json()
            ], $response->status());
        }

        $products = $response->json('products') ?? [];
        $synced = 0;
        $failed = 0;

        foreach ($products as $product) {
            try {
                $this->webhookService->syncProduct($shop['shop_domain'], $product);
                $synced++;
            } catch (\Exception $e) {
                $failed++;
                Log::error('Shopify product sync failed', [
                    'product_id' => $product['id'] ?? 'unknown',
                    'error' => $e->getMessage()
                ]);
            }
        }

        return response()->json([
            'success' => true,
            'message' => "Synced $synced products from Shopify",
            'total' => count($products),
            'synced' => $synced,
            'failed' => $failed
        ]);
    }

    /**
     * Create Product in Shopify
     */
    public function storeProduct(Request $request)
    {
        try {
            $shop = Integration::getShopifyCredentials();

            if (!$shop) {
                return response()->json([
                    'success' => false,
                    'message' => "Shop not found. Please connect your shop first."
                ], 404);
            }

            $productData = [
                'product' => [
                    'title' => $request->input('title'),
                    'body_html' => $request->input('description'),
                    'vendor' => $request->input('vendor', 'CRM'),
                    'product_type' => $request->input('product_type'),
                    'status' => $request->input('status', 'draft'),
                ]
            ];

            // Add variants if provided
            if ($request->has('price')) {
                $productData['product']['variants'] = [
                    [
                        'price' => $request->input('price'),
                        'sku' => $request->input('sku'),
                        'inventory_quantity' => $request->input('inventory_quantity', 0),
                    ]
                ];
            }

            $response = Http::withHeaders([
                'X-Shopify-Access-Token' => $shop['access_token'],
                'Content-Type' => 'application/json',
            ])->post("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/products.json", $productData);

            if ($response->successful()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Product created in Shopify successfully',
                    'data' => $response->json('product')
                ]);
            }

            Log::error("Shopify Create Product Failed", [
                'shop' => $shop['shop_domain'],
                'status' => $response->status(),
                'response' => $response->json(),
                'payload' => $productData
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Shopify API Error',
                'error' => $response->json()
            ], $response->status());
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Server Error',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update Product in Shopify
     */
    public function updateProduct(Request $request, $productId)
    {
        try {
            $shop = Integration::getShopifyCredentials();

            if (!$shop) {
                return response()->json(['success' => false, 'message' => "Shop not found"], 404);
            }

            $productData = ['product' => $request->all()];

            $response = Http::withHeaders([
                'X-Shopify-Access-Token' => $shop['access_token'],
                'Content-Type' => 'application/json',
            ])->put("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/products/{$productId}.json", $productData);

            if ($response->successful()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Product updated successfully',
                    'data' => $response->json('product')
                ]);
            }

            return response()->json([
                'success' => false,
                'message' => 'Failed to update product',
                'error' => $response->json()
            ], $response->status());
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => 'Server Error', 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Delete Product from Shopify
     */
    public function deleteProduct($productId)
    {
        $shop = Integration::getShopifyCredentials();

        if (!$shop) {
            return response()->json(['success' => false, 'message' => "Shop not found"], 404);
        }

        $response = Http::withHeaders([
            'X-Shopify-Access-Token' => $shop['access_token'],
        ])->delete("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/products/{$productId}.json");

        if ($response->successful()) {
            return response()->json([
                'success' => true,
                'message' => 'Product deleted successfully'
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'Failed to delete product',
            'error' => $response->json()
        ], $response->status());
    }

    /**
     * Get Orders from Shopify
     */
    public function getOrders()
    {
        $shop = Integration::getShopifyCredentials();

        if (!$shop) {
            return response()->json(['success' => false, 'message' => "Shop not found"], 404);
        }

        $response = Http::withHeaders([
            'X-Shopify-Access-Token' => $shop['access_token'],
        ])->get("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/orders.json");

        if ($response->ok()) {
            return response()->json([
                'success' => true,
                'data' => $response->json('orders')
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch orders from Shopify',
            'error' => $response->json()
        ], $response->status());
    }

    /**
     * Create Order in Shopify
     */
    public function storeOrder(Request $request)
    {
        try {
            $shop = Integration::getShopifyCredentials();

            if (!$shop) {
                return response()->json([
                    'success' => false,
                    'message' => "Shop not found. Please connect your shop first."
                ], 404);
            }

            $orderData = [
                'order' => [
                    'line_items' => $request->input('line_items'), // Array of products
                    'customer' => $request->input('customer'), // Customer details
                    'financial_status' => $request->input('financial_status', 'pending'),
                    'send_receipt' => $request->input('send_receipt', false),
                    'send_fulfillment_receipt' => $request->input('send_fulfillment_receipt', false),
                ]
            ];

            // Add billing/shipping address if provided
            if ($request->has('billing_address')) {
                $orderData['order']['billing_address'] = $request->input('billing_address');
            }

            if ($request->has('shipping_address')) {
                $orderData['order']['shipping_address'] = $request->input('shipping_address');
            }

            // Add transactions if provided (for paid orders)
            if ($request->has('transactions')) {
                $orderData['order']['transactions'] = $request->input('transactions');
            }

            $response = Http::withHeaders([
                'X-Shopify-Access-Token' => $shop['access_token'],
                'Content-Type' => 'application/json',
            ])->post("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/orders.json", $orderData);

            if ($response->successful()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Order created in Shopify successfully',
                    'data' => $response->json('order')
                ]);
            }

            Log::error("Shopify Create Order Failed", [
                'shop' => $shop['shop_domain'],
                'status' => $response->status(),
                'response' => $response->json(),
                'payload' => $orderData
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Shopify API Error',
                'error' => $response->json()
            ], $response->status());
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Server Error',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update Order in Shopify
     */
    public function updateOrder(Request $request, $orderId)
    {
        try {
            $shop = Integration::getShopifyCredentials();

            if (!$shop) {
                return response()->json(['success' => false, 'message' => "Shop not found"], 404);
            }

            // Orders have limited update capabilities (notes, tags, shipping address, etc.)
            $orderData = ['order' => $request->all()];

            $response = Http::withHeaders([
                'X-Shopify-Access-Token' => $shop['access_token'],
                'Content-Type' => 'application/json',
            ])->put("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/orders/{$orderId}.json", $orderData);

            if ($response->successful()) {
                $order = $response->json('order');
                $order['shopify_admin_url'] = "https://{$shop['shop_domain']}/admin/orders/{$order['id']}";

                return response()->json([
                    'success' => true,
                    'message' => 'Order updated successfully',
                    'data' => $order
                ]);
            }

            return response()->json([
                'success' => false,
                'message' => 'Failed to update order',
                'error' => $response->json()
            ], $response->status());
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => 'Server Error', 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Delete Order from Shopify
     */
    public function deleteOrder($orderId)
    {
        $shop = Integration::getShopifyCredentials();

        if (!$shop) {
            return response()->json(['success' => false, 'message' => "Shop not found"], 404);
        }

        $response = Http::withHeaders([
            'X-Shopify-Access-Token' => $shop['access_token'],
        ])->delete("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/orders/{$orderId}.json");

        if ($response->successful()) {
            return response()->json([
                'success' => true,
                'message' => 'Order deleted successfully'
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'Failed to delete order',
            'error' => $response->json()
        ], $response->status());
    }

    /**
     * Get Transactions for an Order
     */
    public function getTransactions($orderId)
    {
        $shop = Integration::getShopifyCredentials();

        if (!$shop) {
            return response()->json(['success' => false, 'message' => "Shop not found"], 404);
        }

        $response = Http::withHeaders([
            'X-Shopify-Access-Token' => $shop['access_token'],
        ])->get("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/orders/{$orderId}/transactions.json");

        if ($response->ok()) {
            return response()->json([
                'success' => true,
                'data' => $response->json('transactions')
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch transactions from Shopify',
            'error' => $response->json()
        ], $response->status());
    }

    /**
     * Create a Transaction (Payment)
     */
    public function createTransaction(Request $request, $orderId)
    {
        try {
            $shop = Integration::getShopifyCredentials();

            if (!$shop) {
                return response()->json([
                    'success' => false,
                    'message' => "Shop not found."
                ], 404);
            }

            $transactionData = [
                'transaction' => [
                    'kind' => $request->input('kind', 'sale'), // sale, authorization, capture, void, refund
                    'amount' => $request->input('amount'),
                    'currency' => $request->input('currency', 'USD'),
                    'gateway' => $request->input('gateway', 'manual'),
                    'source' => $request->input('source', 'external'),
                ]
            ];

            // Add test mode if specified
            if ($request->has('test')) {
                $transactionData['transaction']['test'] = $request->input('test');
            }

            $response = Http::withHeaders([
                'X-Shopify-Access-Token' => $shop['access_token'],
                'Content-Type' => 'application/json',
            ])->post("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/orders/{$orderId}/transactions.json", $transactionData);

            if ($response->successful()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Transaction created successfully',
                    'data' => $response->json('transaction')
                ]);
            }

            Log::error("Shopify Create Transaction Failed", [
                'shop' => $shop->shop_domain,
                'order_id' => $orderId,
                'status' => $response->status(),
                'response' => $response->json(),
                'payload' => $transactionData
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Shopify API Error',
                'error' => $response->json()
            ], $response->status());
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Server Error',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Capture Payment (for authorized payments)
     */
    public function capturePayment(Request $request, $orderId)
    {
        try {
            $shop = Integration::getShopifyCredentials();

            if (!$shop) {
                return response()->json([
                    'success' => false,
                    'message' => "Shop not found."
                ], 404);
            }

            $captureData = [
                'transaction' => [
                    'kind' => 'capture',
                    'amount' => $request->input('amount'),
                ]
            ];

            $response = Http::withHeaders([
                'X-Shopify-Access-Token' => $shop['access_token'],
                'Content-Type' => 'application/json',
            ])->post("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/orders/{$orderId}/transactions.json", $captureData);

            if ($response->successful()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Payment captured successfully',
                    'data' => $response->json('transaction')
                ]);
            }

            // Check for "Unable to find parent transaction" error
            $errorData = $response->json();
            $isParentTransactionError = isset($errorData['errors']['base']) &&
                in_array('Unable to find parent transaction', $errorData['errors']['base']);

            if ($isParentTransactionError) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot capture payment: No authorization found',
                    'error' => $errorData,
                    'help' => [
                        'reason' => 'Capture requires a prior authorization transaction',
                        'solution' => 'Use one of these approaches:',
                        'option_1' => 'Create a direct payment with kind="sale" instead of capture',
                        'option_2' => 'First create an authorization (kind="authorization"), then capture it',
                        'example_direct_payment' => [
                            'method' => 'POST',
                            'url' => "/api/v1/shopify/{$id}/orders/{$orderId}/transactions",
                            'body' => [
                                'kind' => 'sale',
                                'amount' => $request->input('amount'),
                                'gateway' => 'manual'
                            ]
                        ]
                    ]
                ], 400);
            }

            return response()->json([
                'success' => false,
                'message' => 'Failed to capture payment',
                'error' => $errorData
            ], $response->status());
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Server Error',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Refund Payment
     */
    public function refundPayment(Request $request, $orderId)
    {
        try {
            $shop = Integration::getShopifyCredentials();

            if (!$shop) {
                return response()->json([
                    'success' => false,
                    'message' => "Shop not found."
                ], 404);
            }

            $refundData = [
                'refund' => [
                    'currency' => $request->input('currency', 'USD'),
                    'notify' => $request->input('notify', true),
                    'note' => $request->input('note', 'Refund processed'),
                ]
            ];

            // Add refund line items if provided
            if ($request->has('refund_line_items')) {
                $refundData['refund']['refund_line_items'] = $request->input('refund_line_items');
            }

            // Add shipping refund if provided
            if ($request->has('shipping')) {
                $refundData['refund']['shipping'] = $request->input('shipping');
            }

            // Add transactions for refund
            if ($request->has('transactions')) {
                $refundData['refund']['transactions'] = $request->input('transactions');
            } else {
                // Fetch existing transactions to get parent_id
                $transactionsResponse = Http::withHeaders([
                    'X-Shopify-Access-Token' => $shop['access_token'],
                ])->get("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/orders/{$orderId}/transactions.json");

                $parentTransactionId = null;

                if ($transactionsResponse->ok()) {
                    $transactions = $transactionsResponse->json('transactions');

                    // Find the first successful payment transaction (sale, capture, or authorization)
                    foreach ($transactions as $transaction) {
                        if (in_array($transaction['kind'], ['sale', 'capture']) && $transaction['status'] === 'success') {
                            $parentTransactionId = $transaction['id'];
                            break;
                        }
                    }
                }

                // Build refund transaction
                $refundTransaction = [
                    'kind' => 'refund',
                    'gateway' => $request->input('gateway', 'manual'),
                    'amount' => $request->input('amount'),
                ];

                // Add parent_id if found
                if ($parentTransactionId) {
                    $refundTransaction['parent_id'] = $parentTransactionId;
                }

                $refundData['refund']['transactions'] = [$refundTransaction];
            }

            $response = Http::withHeaders([
                'X-Shopify-Access-Token' => $shop['access_token'],
                'Content-Type' => 'application/json',
            ])->post("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/orders/{$orderId}/refunds.json", $refundData);

            if ($response->successful()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Refund processed successfully',
                    'data' => $response->json('refund')
                ]);
            }

            Log::error("Shopify Refund Failed", [
                'shop' => $shop['shop_domain'],
                'order_id' => $orderId,
                'status' => $response->status(),
                'response' => $response->json(),
                'payload' => $refundData
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to process refund',
                'error' => $response->json()
            ], $response->status());
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Server Error',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Void (Cancel) Payment
     * This acts as the "delete" for authorized payments
     */
    public function voidPayment(Request $request, $orderId)
    {
        try {
            $shop = Integration::getShopifyCredentials();
            if (!$shop) return response()->json(['success' => false, 'message' => "Shop not found"], 404);

            $voidData = [
                'transaction' => [
                    'kind' => 'void',
                    'gateway' => $request->input('gateway', 'manual') // Explicitly require a gateway
                ]
            ];

            $parentTransactionId = $request->input('parent_id');

            // If parent ID is missing, we MUST find it for void to work
            if (!$parentTransactionId) {
                $transactionsResponse = Http::withHeaders([
                    'X-Shopify-Access-Token' => $shop['access_token'],
                ])->get("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/orders/{$orderId}/transactions.json");

                if ($transactionsResponse->ok()) {
                    foreach ($transactionsResponse->json('transactions') as $transaction) {
                        // Look for a successful authorization to void
                        if ($transaction['kind'] === 'authorization' && $transaction['status'] === 'success') {
                            $parentTransactionId = $transaction['id'];
                            // Use the gateway from the parent transaction if not explicitly provided
                            if (!$request->has('gateway')) {
                                $voidData['transaction']['gateway'] = $transaction['gateway'];
                            }
                            break;
                        }
                    }
                }
            }

            if ($parentTransactionId) {
                $voidData['transaction']['parent_id'] = $parentTransactionId;
            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Unable to void payment: No authorized transaction found to void.',
                    'help' => 'Voiding requires an existing "authorization" transaction. If you wanted to refund a "sale" or "capture", use the refund endpoint instead.'
                ], 400);
            }

            $response = Http::withHeaders([
                'X-Shopify-Access-Token' => $shop['access_token'],
                'Content-Type' => 'application/json',
            ])->post("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/orders/{$orderId}/transactions.json", $voidData);

            if ($response->successful()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Payment voided successfully',
                    'data' => $response->json('transaction'),
                    'shopify_admin_url' => "https://{$shop->shop_domain}/admin/orders/{$orderId}"
                ]);
            }

            return response()->json([
                'success' => false,
                'message' => 'Failed to void payment',
                'error' => $response->json()
            ], $response->status());
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => 'Server Error', 'error' => $e->getMessage()], 500);
        }
    }

    // ==================== Webhook Management ====================

    /**
     * Register webhooks for a shop
     */
    public function registerWebhooks()
    {
        $shop = Integration::getShopifyCredentials();
        if (!$shop) {
            return response()->json(['success' => false, 'message' => "Shop not found"], 404);
        }

        $webhookUrl = config('app.url') . '/api/v1/shopify/webhooks';

        $topics = [
            'customers/create',
            'customers/update',
            'customers/delete',
            'products/create',
            'products/update',
            'products/delete',
            'orders/create',
            'orders/updated',
            'orders/cancelled',
            'orders/paid',
        ];

        $registered = [];
        $failed = [];

        foreach ($topics as $topic) {
            $response = Http::withHeaders([
                'X-Shopify-Access-Token' => $shop['access_token'],
                'Content-Type' => 'application/json',
            ])->post("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/webhooks.json", [
                'webhook' => [
                    'topic' => $topic,
                    'address' => $webhookUrl,
                    'format' => 'json'
                ]
            ]);

            if ($response->successful()) {
                $registered[] = $topic;
            } else {
                $failed[] = [
                    'topic' => $topic,
                    'error' => $response->json()
                ];
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Webhook registration completed',
            'webhook_url' => $webhookUrl,
            'registered' => $registered,
            'failed' => $failed
        ]);
    }

    /**
     * List all webhooks for a shop
     */
    public function listWebhooks()
    {
        $shop = Integration::getShopifyCredentials();
        if (!$shop) {
            return response()->json(['success' => false, 'message' => "Shop not found"], 404);
        }

        $response = Http::withHeaders([
            'X-Shopify-Access-Token' => $shop['access_token'],
        ])->get("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/webhooks.json");
        dd($response->json());

        if ($response->ok()) {
            return response()->json([
                'success' => true,
                'data' => $response->json('webhooks')
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch webhooks',
            'error' => $response->json()
        ], $response->status());
    }

    /**
     * Delete a webhook
     */
    public function deleteWebhook($webhookId)
    {
        $shop = Integration::getShopifyCredentials();
        if (!$shop) {
            return response()->json(['success' => false, 'message' => "Shop not found"], 404);
        }

        $response = Http::withHeaders([
            'X-Shopify-Access-Token' => $shop['access_token'],
        ])->delete("https://{$shop['shop_domain']}/admin/api/{$shop['api_version']}/webhooks/{$webhookId}.json");

        if ($response->successful()) {
            return response()->json([
                'success' => true,
                'message' => 'Webhook deleted successfully'
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'Failed to delete webhook',
            'error' => $response->json()
        ], $response->status());
    }

    /**
     * Auto-register webhooks after installation (private helper)
     */
    private function autoRegisterWebhooks($shop)
    {
        $webhookUrl = config('app.url') . '/api/v1/shopify/webhooks';

        $topics = [
            'customers/create',
            'customers/update',
            'customers/delete',
            'products/create',
            'products/update',
            'orders/create',
            'orders/updated',
            'orders/paid',
        ];

        foreach ($topics as $topic) {
            try {
                Http::withHeaders([
                    'X-Shopify-Access-Token' => $shop['access_token'],
                    'Content-Type' => 'application/json',
                ])->post("https://{$shop['shop_domain']}/admin/api/2024-01/webhooks.json", [
                    'webhook' => [
                        'topic' => $topic,
                        'address' => $webhookUrl,
                        'format' => 'json'
                    ]
                ]);
            } catch (\Exception $e) {
                Log::error("Failed to register webhook", [
                    'topic' => $topic,
                    'shop' => $shop['shop_domain'],
                    'error' => $e->getMessage()
                ]);
            }
        }
    }
}

<?php

namespace App\Services;

use App\Models\Tenant\Integration;
use App\Models\Tenant\Product;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ShopifyService
{
    protected $apiVersion = '2024-01';

    /**
     * Get Shopify Credentials
     */
    protected function getCredentials()
    {
        $shop = Integration::getShopifyCredentials();

        if (!$shop || !$shop['access_token']) {
            throw new \Exception('Shopify credentials not found or invalid.');
        }

        return $shop;
    }

    /**
     * Sync a CRM Product to Shopify
     *
     * @param Product $product
     * @return array
     */
    public function syncProductToShopify(Product $product)
    {
        $shop = $this->getCredentials();
        $domain = $shop['shop_domain'];
        $token = $shop['access_token'];

        // Map Product Data
        $productData = [
            'product' => [
                'title' => $product->product_name,
                'body_html' => $product->description,
                'vendor' => $product->vendor_name ?? 'CRM',
                'product_type' => $product->category ? $product->category->name : 'General',
                'status' => $product->is_active ? 'active' : 'draft',
                'variants' => [
                    [
                        'price' => $product->unit_price,
                        'sku' => $product->product_code,
                        'inventory_quantity' => $product->quantity_in_stock,
                        'taxable' => $product->taxable,
                        'inventory_management' => 'shopify' // Optional: if we want Shopify to track inventory
                    ]
                ]
            ]
        ];

        // Handle Images
        $images = [];
        if ($product->product_image) {
            // Ensure it's a full URL
            $images[] = ['src' => url($product->product_image)];
        }

        if (!empty($product->images_json)) {
            foreach ($product->images_json as $img) {
                if (is_string($img)) {
                    $images[] = ['src' => url($img)];
                } elseif (is_array($img) && isset($img['url'])) {
                    $images[] = ['src' => url($img['url'])];
                }
            }
        }

        if (!empty($images)) {
            $productData['product']['images'] = $images;
        }

        // Determine if Create or Update
        // Relaxed check: if we have a Shopify ID, treat it as an update. 
        // We can optionally check domain, but strict equality might fail if protocols differ.
        $isUpdate = !empty($product->shopify_product_id);

        try {
            if ($isUpdate) {
                // Update existing product
                $endpoint = "https://{$domain}/admin/api/{$this->apiVersion}/products/{$product->shopify_product_id}.json";
                $response = Http::withHeaders([
                    'X-Shopify-Access-Token' => $token,
                    'Content-Type' => 'application/json',
                ])->put($endpoint, $productData);
            } else {
                // Create new product
                $endpoint = "https://{$domain}/admin/api/{$this->apiVersion}/products.json";
                $response = Http::withHeaders([
                    'X-Shopify-Access-Token' => $token,
                    'Content-Type' => 'application/json',
                ])->post($endpoint, $productData);
            }

            if ($response->successful()) {
                $shopifyProduct = $response->json('product');

                // Update local product with Shopify ID
                $product->forceFill([
                    'shopify_product_id' => (string) $shopifyProduct['id'],
                    'shopify_shop_domain' => $domain,
                    'shopify_synced_at' => now(),
                ])->save();

                // 🔹 Update Inventory Level
                // Product update endpoint ignores inventory_quantity if inventory tracked at multiple locations
                if (isset($shopifyProduct['variants'][0]['inventory_item_id'])) {
                    $inventoryItemId = $shopifyProduct['variants'][0]['inventory_item_id'];
                    $locationId = $this->getPrimaryLocationId($shop);

                    if ($locationId) {
                        $this->updateInventoryLevel($shop, $inventoryItemId, $locationId, $product->quantity_in_stock);
                    }
                }

                return [
                    'success' => true,
                    'message' => $isUpdate ? 'Product updated on Shopify' : 'Product created on Shopify',
                    'data' => $shopifyProduct
                ];
            } else {
                Log::error('Shopify Sync Failed', [
                    'product_id' => $product->id,
                    'response' => $response->json(),
                    'status' => $response->status()
                ]);

                return [
                    'success' => false,
                    'message' => 'Failed to sync product to Shopify',
                    'error' => $response->json()
                ];
            }
        } catch (\Exception $e) {
            Log::error('Shopify Sync Exception', [
                'product_id' => $product->id,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Exception during Shopify sync: ' . $e->getMessage()
            ];
        }
    }

    /**
     * Get Primary Location ID from Shopify
     */
    protected function getPrimaryLocationId($shop)
    {
        // Check cache or Integration settings if we store it (we don't currently)
        // For now, fetch from Shopify

        $response = Http::withHeaders([
            'X-Shopify-Access-Token' => $shop['access_token'],
        ])->get("https://{$shop['shop_domain']}/admin/api/{$this->apiVersion}/locations.json");

        if ($response->successful()) {
            $locations = $response->json('locations');
            // Return first active location
            foreach ($locations as $location) {
                if ($location['active']) {
                    return $location['id'];
                }
            }
        }

        return null;
    }

    /**
     * Update Inventory Level for a specific item at a location
     */
    protected function updateInventoryLevel($shop, $inventoryItemId, $locationId, $quantity)
    {
        $endpoint = "https://{$shop['shop_domain']}/admin/api/{$this->apiVersion}/inventory_levels/set.json";

        $payload = [
            'location_id' => $locationId,
            'inventory_item_id' => $inventoryItemId,
            'available' => $quantity
        ];

        $response = Http::withHeaders([
            'X-Shopify-Access-Token' => $shop['access_token'],
            'Content-Type' => 'application/json',
        ])->post($endpoint, $payload);

        if (!$response->successful()) {
            Log::error('Shopify Inventory Update Failed', [
                'inventory_item_id' => $inventoryItemId,
                'location_id' => $locationId,
                'quantity' => $quantity,
                'response' => $response->json()
            ]);
        }

        return $response->successful();
    }
    public function bulkSyncProducts(array $productIds = null)
    {
        $query = Product::query();

        if ($productIds) {
            $query->whereIn('id', $productIds);
        }

        $products = $query->get();
        $results = [
            'total' => $products->count(),
            'success' => 0,
            'failed' => 0,
            'already_synced' => 0,
            'successful' => [],
            'details' => []
        ];

        foreach ($products as $product) {
            if ($product->shopify_product_id) {
                $results['already_synced']++;
                continue;
            }
            $syncResult = $this->syncProductToShopify($product);

            if ($syncResult['success']) {
                $results['success']++;

                // Refresh to get the latest data from DB
                $product->refresh();

                $results['successful'][] = [
                    'id' => $product->id,
                    'shopify_product_id' => $product->shopify_product_id,
                    'shopify_shop_domain' => $product->shopify_shop_domain,
                ];
            } else {
                $results['failed']++;
                $results['details'][] = [
                    'product_id' => $product->id,
                    'product_name' => $product->product_name,
                    'error' => $syncResult['message']
                ];
            }
        }

        return $results;
    }

    /**
     * Delete a product from Shopify
     *
     * @param Product $product
     * @return array
     */
    public function deleteProductFromShopify(Product $product)
    {
        $shop = $this->getCredentials();
        $domain = $shop['shop_domain'];
        $token = $shop['access_token'];

        if (!$product->shopify_product_id) {
            return [
                'success' => false,
                'message' => 'Product is not linked to Shopify'
            ];
        }

        try {
            $endpoint = "https://{$domain}/admin/api/{$this->apiVersion}/products/{$product->shopify_product_id}.json";

            Log::info('Shopify Delete Request', [
                'product_id' => $product->id,
                'shopify_product_id' => $product->shopify_product_id,
                'endpoint' => $endpoint
            ]);

            $response = Http::withHeaders([
                'X-Shopify-Access-Token' => $token,
                'Content-Type' => 'application/json',
            ])->delete($endpoint);

            Log::info('Shopify Delete Response', [
                'status' => $response->status(),
                'successful' => $response->successful(),
                'body' => $response->body()
            ]);

            if ($response->successful()) {
                // Remove Shopify connection details from local product
                $product->forceFill([
                    'shopify_product_id' => null,
                    'shopify_shop_domain' => null,
                    'shopify_synced_at' => null,
                ])->save();

                return [
                    'success' => true,
                    'message' => 'Product deleted from Shopify'
                ];
            } else {
                Log::error('Shopify Delete Failed', [
                    'product_id' => $product->id,
                    'shopify_id' => $product->shopify_product_id,
                    'response' => $response->json(),
                    'status' => $response->status()
                ]);

                return [
                    'success' => false,
                    'message' => 'Failed to delete product from Shopify',
                    'error' => $response->json()
                ];
            }
        } catch (\Exception $e) {
            Log::error('Shopify Delete Exception', [
                'product_id' => $product->id,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Exception during Shopify delete: ' . $e->getMessage()
            ];
        }
    }
}

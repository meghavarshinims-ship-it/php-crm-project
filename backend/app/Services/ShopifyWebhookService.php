<?php

namespace App\Services;

use App\Models\Tenant\Contact;
use App\Models\Tenant\Product;
// use App\Models\Tenant\ShopifyOrder;
use App\Models\Tenant\LeadSource;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class ShopifyWebhookService
{
    /**
     * Sync customer from Shopify to CRM Contact
     */
    public function syncCustomer(string $shopDomain, array $customerData)
    {
        try {
            $shopifyCustomerId = $customerData['id'];

            $firstName = $customerData['first_name'] ?? 'Shopify';
            $lastName  = $customerData['last_name'] ?? 'Customer';

            // Find existing contact
            $contact = Contact::byShopifyId($shopifyCustomerId, $shopDomain)->first();

            // Ensure lead source exists and get its id
            $sourceId = $this->getOrCreateLeadSource('shopify');

            $contactData = [
                'shopify_customer_id' => $shopifyCustomerId,
                'shopify_shop_domain' => $shopDomain,

                'first_name' => $firstName,
                'last_name'  => $lastName,
                'full_name'  => $firstName . ' ' . $lastName,
                'source_id' => $sourceId,

                'email'    => $customerData['email'] ?? null,
                'phone_no' => str_replace('+', '', $customerData['phone'])
                    ?? str_replace('+', '', $customerData['default_address']['phone']) ?? null,

                'shopify_synced_at' => now(),
                'geo_status'        => 'pending',
            ];

            // Address mapping
            if (!empty($customerData['default_address'])) {
                $address = $customerData['default_address'];

                $contactData['address']  = $address['address1'] ?? null;
                $contactData['zip_code'] = $address['zip'] ?? null;
            }

            if ($contact) {
                $contact->update($contactData);
                try {
                    app(\App\Services\EmailSequenceService::class)->triggerWelcomeEmails('Contact Updated', 'Contact', $contact->id);
                } catch (\Exception $e) {
                    \Illuminate\Support\Facades\Log::error('Contact Updated Email Trigger failed: ' . $e->getMessage());
                }

                Log::info('Shopify customer synced successfully', [
                    'shopify_customer_id' => $shopifyCustomerId,
                    'contact_id'          => $contact->id,
                    'shop'                => $shopDomain,
                    'customerData'        => $customerData,
                ]);
            } else {
                $contact = Contact::create($contactData);
                try {
                    app(\App\Services\EmailSequenceService::class)->triggerWelcomeEmails('Contact Created', 'Contact', $contact->id);
                } catch (\Exception $e) {
                    Log::error('Contact Created Email Trigger failed: ' . $e->getMessage());
                }

                Log::info('Shopify customer created in CRM', [
                    'shopify_customer_id' => $shopifyCustomerId,
                    'contact_id' => $contact->id,
                ]);
            }

            return $contact;
        } catch (\Exception $e) {
            Log::error('Failed to sync Shopify customer', [
                'shop'        => $shopDomain,
                'customer_id' => $customerData['id'] ?? null,
                'error'       => $e->getMessage(),
            ]);

            throw $e;
        }
    }

    /**
     * Get or create a LeadSource by name and return its id
     */
    private function getOrCreateLeadSource(string $sourceName)
    {
        try {
            $source = LeadSource::where('name', $sourceName)->first();

            if (!$source) {
                $source = LeadSource::create([
                    'name' => $sourceName,
                    'description' => 'Automatically created from Shopify integration',
                    'is_active' => true,
                ]);

                Log::info('Created new lead source', ['source_id' => $source->id, 'name' => $sourceName]);
            }

            return $source->id;
        } catch (\Exception $e) {
            Log::error('Failed to get or create lead source', ['source' => $sourceName, 'error' => $e->getMessage()]);
            return null;
        }
    }


    /**
     * Delete customer from CRM (soft delete)
     */
    public function deleteCustomer(string $shopDomain, array $customerData)
    {
        try {
            $shopifyCustomerId = $customerData['id'];

            $contact = Contact::byShopifyId($shopifyCustomerId, $shopDomain)->first();

            if ($contact) {
                $contact->delete();
                Log::info("Shopify customer deleted from CRM", [
                    'shopify_customer_id' => $shopifyCustomerId,
                    'contact_id' => $contact->id
                ]);
                return true;
            }

            Log::warning("Shopify customer not found for deletion", [
                'shopify_customer_id' => $shopifyCustomerId
            ]);
            return false;
        } catch (\Exception $e) {
            Log::error("Failed to delete Shopify customer", [
                'shop' => $shopDomain,
                'customer_id' => $customerData['id'] ?? null,
                'error' => $e->getMessage()
            ]);
            throw $e;
        }
    }

    /**
     * Sync product from Shopify to CRM Product
     */
    public function syncProduct(string $shopDomain, array $productData)
    {
        try {
            $shopifyProductId = $productData['id'];

            // Find existing product or create new
            $product = Product::query()
                ->where('shopify_product_id', $shopifyProductId)
                ->where('shopify_shop_domain', $shopDomain)
                ->first();

            // Get first variant for price/sku
            $firstVariant = $productData['variants'][0] ?? [];

            // Determine Product Code (SKU)
            $sku = $firstVariant['sku'] ?? null;
            if (empty($sku)) {
                // Generate a unique code if SKU is missing
                $productCode = 'SP-' . $shopifyProductId;
            } else {
                $productCode = $sku;
            }

            // Extract all images
            $images = [];
            if (!empty($productData['images'])) {
                foreach ($productData['images'] as $image) {
                    $images[] = [
                        'id' => $image['id'] ?? null,
                        'src' => $image['src'] ?? null,
                        'position' => $image['position'] ?? null,
                        'width' => $image['width'] ?? null,
                        'height' => $image['height'] ?? null,
                        'alt' => $image['alt'] ?? null,
                    ];
                }
            }

            $productPayload = [
                // Shopify identification
                'shopify_product_id' => $shopifyProductId,
                'shopify_shop_domain' => $shopDomain,

                // Core product details
                'product_name' => $productData['title'],
                'product_code' => $productCode,
                'description' => strip_tags($productData['body_html'] ?? ''),

                // Vendor and manufacturer
                'vendor_name' => $productData['vendor'] ?? null,
                'manufacturer' => $productData['vendor'] ?? null, // Using vendor as manufacturer

                // Pricing and inventory
                'unit_price' => $firstVariant['price'] ?? 0,
                'quantity_in_stock' => $firstVariant['inventory_quantity'] ?? 0,
                'taxable' => $firstVariant['taxable'] ?? false,

                // Weight/unit information
                'charge_unit' => $firstVariant['weight_unit'] ?? null,

                // Images
                'image_path' => $productData['image']['src'] ?? current($images)['src'] ?? null, // Main image
                'images_json' => $images, // All images array

                // Status and sync
                'is_active' => $productData['status'] === 'active',
                'shopify_synced_at' => now(),
            ];

            if ($product) {
                // Update existing product
                $product->update($productPayload);
                Log::info("Shopify product updated in CRM", [
                    'shopify_product_id' => $shopifyProductId,
                    'product_id' => $product->id
                ]);
            } else {
                // Create new product
                $product = Product::create($productPayload);
                Log::info("Shopify product created in CRM", [
                    'shopify_product_id' => $shopifyProductId,
                    'product_id' => $product->id
                ]);
            }

            return $product;
        } catch (\Exception $e) {
            Log::error("Failed to sync Shopify product", [
                'shop' => $shopDomain,
                'product_id' => $productData['id'] ?? null,
                'error' => $e->getMessage()
            ]);
            throw $e;
        }
    }

    /**
     * Delete product from CRM (soft delete)
     */
    public function deleteProduct(string $shopDomain, array $productData)
    {
        try {
            $shopifyProductId = $productData['id'];

            $product = Product::byShopifyId($shopifyProductId, $shopDomain)->first();

            if ($product) {
                $product->delete();
                Log::info("Shopify product deleted from CRM", [
                    'shopify_product_id' => $shopifyProductId,
                    'product_id' => $product->id
                ]);
                return true;
            }

            Log::warning("Shopify product not found for deletion", [
                'shopify_product_id' => $shopifyProductId
            ]);
            return false;
        } catch (\Exception $e) {
            Log::error("Failed to delete Shopify product", [
                'shop' => $shopDomain,
                'product_id' => $productData['id'] ?? null,
                'error' => $e->getMessage()
            ]);
            throw $e;
        }
    }

    /**
     * Sync order from Shopify to CRM
     */
    public function syncOrder(string $shopDomain, array $orderData)
    {
        try {
            $shopifyOrderId = $orderData['id'];

            // Find existing order or create new
            $order = ShopifyOrder::byShop($shopDomain)
                ->byShopifyId($shopifyOrderId)
                ->first();

            // Try to find matching contact by email
            $contactId = null;
            if (!empty($orderData['email'])) {
                $contact = Contact::where('email', $orderData['email'])->first();
                if ($contact) {
                    $contactId = $contact->id;
                }
            }

            // If customer has Shopify customer ID, try to match
            if (!$contactId && isset($orderData['customer']['id'])) {
                $contact = Contact::byShopifyId($orderData['customer']['id'], $shopDomain)->first();
                if ($contact) {
                    $contactId = $contact->id;
                }
            }

            $orderPayload = [
                'shopify_order_id' => $shopifyOrderId,
                'shopify_shop_domain' => $shopDomain,
                'contact_id' => $contactId,
                'order_number' => $orderData['order_number'] ?? $orderData['name'] ?? null,
                'email' => $orderData['email'],
                'total_price' => $orderData['total_price'] ?? 0,
                'currency' => $orderData['currency'] ?? 'USD',
                'financial_status' => $orderData['financial_status'] ?? 'pending',
                'fulfillment_status' => $orderData['fulfillment_status'],
                'order_data' => $orderData,
                'shopify_created_at' => isset($orderData['created_at']) ? Carbon::parse($orderData['created_at']) : null,
                'shopify_updated_at' => isset($orderData['updated_at']) ? Carbon::parse($orderData['updated_at']) : null,
                'synced_at' => now(),
            ];

            if ($order) {
                // Update existing order
                $order->update($orderPayload);
                Log::info("Shopify order updated in CRM", [
                    'shopify_order_id' => $shopifyOrderId,
                    'order_id' => $order->id
                ]);
            } else {
                // Create new order
                $order = ShopifyOrder::create($orderPayload);
                Log::info("Shopify order created in CRM", [
                    'shopify_order_id' => $shopifyOrderId,
                    'order_id' => $order->id
                ]);
            }

            return $order;
        } catch (\Exception $e) {
            Log::error("Failed to sync Shopify order", [
                'shop' => $shopDomain,
                'order_id' => $orderData['id'] ?? null,
                'error' => $e->getMessage()
            ]);
            throw $e;
        }
    }
}

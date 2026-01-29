<?php

namespace App\Services;

use App\Models\Tenant\Contact;
use App\Models\Tenant\Product;
use App\Models\Tenant\ShopifyOrder;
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
            $email = $customerData['email'] ?? null;

            // Find existing contact or create new
            $contact = Contact::byShopifyId($shopifyCustomerId, $shopDomain)->first();

            $contactData = [
                'shopify_customer_id' => $shopifyCustomerId,
                'shopify_shop_domain' => $shopDomain,
                'first_name' => $customerData['first_name'] ?? 'Shopify',
                'last_name' => $customerData['last_name'] ?? 'Customer',
                'email' => $email,
                'phone_no' => $customerData['phone'] ?? $customerData['default_address']['phone'] ?? null,
                'shopify_synced_at' => now(),
            ];

            // Add address if available
            if (isset($customerData['default_address'])) {
                $address = $customerData['default_address'];
                $contactData['address'] = $address['address1'] ?? null;
                $contactData['zip_code'] = $address['zip'] ?? null;
                // You may want to map city, state, country IDs here
            }

            if ($contact) {
                // Update existing contact
                $contact->update($contactData);
                Log::info("Shopify customer updated in CRM", [
                    'shopify_customer_id' => $shopifyCustomerId,
                    'contact_id' => $contact->id
                ]);
            } else {
                // Create new contact
                $contact = Contact::create($contactData);
                Log::info("Shopify customer created in CRM", [
                    'shopify_customer_id' => $shopifyCustomerId,
                    'contact_id' => $contact->id
                ]);
            }

            return $contact;
        } catch (\Exception $e) {
            Log::error("Failed to sync Shopify customer", [
                'shop' => $shopDomain,
                'customer_id' => $customerData['id'] ?? null,
                'error' => $e->getMessage()
            ]);
            throw $e;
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
            $product = Product::byShopifyId($shopifyProductId, $shopDomain)->first();

            // Get first variant for pricing
            $firstVariant = $productData['variants'][0] ?? null;

            $productPayload = [
                'shopify_product_id' => $shopifyProductId,
                'shopify_shop_domain' => $shopDomain,
                'product_name' => $productData['title'],
                'description' => strip_tags($productData['body_html'] ?? ''),
                'unit_price' => $firstVariant['price'] ?? 0,
                'quantity_in_stock' => $firstVariant['inventory_quantity'] ?? 0,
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

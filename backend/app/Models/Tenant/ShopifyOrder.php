<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ShopifyOrder extends Model
{
    use HasFactory, SoftDeletes;

    protected $connection = 'tenant';

    protected $fillable = [
        'shopify_order_id',
        'shopify_shop_domain',
        'contact_id',
        'order_number',
        'email',
        'total_price',
        'currency',
        'financial_status',
        'fulfillment_status',
        'order_data',
        'shopify_created_at',
        'shopify_updated_at',
        'synced_at',
    ];

    protected $casts = [
        'order_data' => 'json',
        'total_price' => 'decimal:2',
        'shopify_created_at' => 'datetime',
        'shopify_updated_at' => 'datetime',
        'synced_at' => 'datetime',
    ];

    /**
     * Get the contact that owns the order
     */
    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }

    /**
     * Scope: Filter by shop domain
     */
    public function scopeByShop($query, $shopDomain)
    {
        return $query->where('shopify_shop_domain', $shopDomain);
    }

    /**
     * Scope: Filter by Shopify order ID
     */
    public function scopeByShopifyId($query, $shopifyOrderId)
    {
        return $query->where('shopify_order_id', $shopifyOrderId);
    }

    /**
     * Scope: Filter by financial status
     */
    public function scopeByFinancialStatus($query, $status)
    {
        return $query->where('financial_status', $status);
    }

    /**
     * Scope: Filter by fulfillment status
     */
    public function scopeByFulfillmentStatus($query, $status)
    {
        return $query->where('fulfillment_status', $status);
    }

    /**
     * Check if order is paid
     */
    public function isPaid()
    {
        return in_array($this->financial_status, ['paid', 'partially_paid']);
    }

    /**
     * Check if order is fulfilled
     */
    public function isFulfilled()
    {
        return $this->fulfillment_status === 'fulfilled';
    }

    /**
     * Get Shopify admin URL for this order
     */
    public function getShopifyAdminUrlAttribute()
    {
        return "https://{$this->shopify_shop_domain}/admin/orders/{$this->shopify_order_id}";
    }
}

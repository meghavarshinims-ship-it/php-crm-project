<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Http\Request;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use App\Models\Tenant\ProductTypeCategory;

class Product extends Model implements HasMedia
{
    use HasFactory, SoftDeletes, InteractsWithMedia;

    protected $connection = 'tenant';

    // protected $guarded = ['id'];
    protected $fillable = [
        'product_name',
        'product_code',
        'is_active',
        'description',
        'owner_id',
        'handler_id',
        'vendor_name',
        'manufacturer',
        'category_id',
        'unit_price',
        'tax',
        'commission_rate',
        'taxable',
        'charge_unit',
        'quantity_in_stock',
        'qty_ordered',
        'reorder_level',
        'quantity_in_demand',
        'sales_start_date',
        'sales_end_date',
        'support_start_date',
        'support_end_date',
        'images_json',
        'image_path',
        'shopify_product_id',
        'shopify_shop_domain',
        'shopify_synced_at',
    ];

    protected $attributes = [
        'unit_price' => 0,
        'commission_rate' => 0,
        'quantity_in_stock' => 0,
        'qty_ordered' => 0,
        'reorder_level' => 0,
        'quantity_in_demand' => 0,
        'is_active' => 1,
        'taxable' => 0,
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'taxable' => 'boolean',
        'sales_start_date' => 'date',
        'sales_end_date' => 'date',
        'support_start_date' => 'date',
        'support_end_date' => 'date',
        'shopify_synced_at' => 'datetime',
        'images_json' => 'array',
        'shopify_product_id' => 'string', // Ensure huge IDs are treated as strings
    ];

    public function owner()
    {
        return $this->belongsTo(Employee::class, 'owner_id');
    }

    public function handler()
    {
        return $this->belongsTo(Employee::class, 'handler_id');
    }

    public function category()
    {
        return $this->belongsTo(ProductTypeCategory::class, 'category_id');
    }

    // Media Library Configuration
    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('product_image')
            ->singleFile();
    }

    public function getProductImageAttribute()
    {
        $media = $this->getFirstMedia('product_image');
        if (!$media) {
            return null;
        }

        // Get the full URL from media library
        $fullUrl = $media->getUrl();

        // The media library stores files in: storage/app/public/{tenant}/{collection}/{id}/filename
        // The public URL should be: /storage/{tenant}/{collection}/{id}/filename
        // We need to extract everything after 'public/' and prepend '/storage/'

        // Parse the URL to get the path
        $parsedUrl = parse_url($fullUrl);
        $path = $parsedUrl['path'] ?? '';

        // Find 'storage/' in the path and extract everything after it
        if (strpos($path, 'storage/') !== false) {
            $relativePath = substr($path, strpos($path, 'storage/'));
            return '/' . $relativePath;
        }

        // Fallback: return the full URL if we can't parse it
        return $fullUrl;
    }

    public static function createFromRequest(Request $request)
    {
        $data = $request->except(['image', 'sync_to_shopify']);

        // Sanitize numeric fields
        $numericFields = [
            'unit_price',
            'commission_rate',
            'quantity_in_stock',
            'qty_ordered',
            'reorder_level',
            'quantity_in_demand'
        ];

        foreach ($numericFields as $field) {
            if (isset($data[$field]) && $data[$field] === '') {
                $data[$field] = 0;
            }
        }

        $product = self::create($data);

        if ($request->hasFile('image')) {
            $product->addMediaFromRequest('image')->toMediaCollection('product_image');
        }

        return $product;
    }

    public function updateFromRequest(Request $request)
    {
        $data = $request->except(['image', 'sync_to_shopify']);

        // Sanitize numeric fields
        $numericFields = [
            'unit_price',
            'commission_rate',
            'quantity_in_stock',
            'qty_ordered',
            'reorder_level',
            'quantity_in_demand'
        ];

        foreach ($numericFields as $field) {
            if (isset($data[$field]) && $data[$field] === '') {
                $data[$field] = 0;
            }
        }

        $this->update($data);

        if ($request->hasFile('image')) {
            $this->addMediaFromRequest('image')->toMediaCollection('product_image');
        }

        return $this;
    }

    /**
     * Scope: Find product by Shopify product ID
     */
    public function scopeByShopifyId($query, $shopifyProductId, $shopDomain = null)
    {
        $query->where('shopify_product_id', $shopifyProductId);

        if ($shopDomain) {
            $query->where('shopify_shop_domain', $shopDomain);
        }

        return $query;
    }

    /**
     * Check if product is from Shopify
     */
    public function isFromShopify()
    {
        return !is_null($this->shopify_product_id);
    }
}

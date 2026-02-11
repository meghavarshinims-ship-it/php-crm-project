<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Tenant\Product;
use App\Services\ShopifyService;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit', 15);

        $query = Product::query()->with(['owner', 'handler', 'category']);

        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);

        if ($lang !== 'en' && !$request->has('translation')) {
            $translate = true;
        }
        $request->merge([
            'translation_lang' => $lang,
            'translation_enabled' => $translate
        ]);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('product_name', 'like', "%{$search}%")
                    ->orWhere('product_code', 'like', "%{$search}%");
            });
        }

        if ($request->filled('sort_by') && $request->filled('sort_order')) {
            $query->orderBy($request->sort_by, $request->sort_order);
        } else {
            $query->orderBy('created_at', 'desc');
        }

        $products = $query->paginate($limit);

        // Append image URL to each product
        $products->getCollection()->transform(function ($product) {
            $product->image_url = url($product->product_image);
            return $product;
        });

        return apiResponse(200, "Products retrieved successfully", ProductResource::collection($products));
    }
    public function list(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit', 15);

        $query = Product::query()->with(['owner', 'handler', 'category']);

        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);

        if ($lang !== 'en' && !$request->has('translation')) {
            $translate = true;
        }
        $request->merge([
            'translation_lang' => $lang,
            'translation_enabled' => $translate,
            'view' => 'list'
        ]);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('product_name', 'like', "%{$search}%")
                    ->orWhere('product_code', 'like', "%{$search}%");
            });
        }

        if ($request->filled('sort_by') && $request->filled('sort_order')) {
            $query->orderBy($request->sort_by, $request->sort_order);
        } else {
            $query->orderBy('created_at', 'desc');
        }

        $products = $query->paginate($limit);

        return apiResponse(200, "Products retrieved successfully", ProductResource::collection($products));
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(ProductRequest $request, ShopifyService $shopifyService)
    {
        try {
            $product = Product::createFromRequest($request);
            $product->load(['owner', 'handler', 'category']);
            $product->image_url = url($product->product_image);

            if ($request->boolean('sync_to_shopify')) {
                $shopifyService->syncProductToShopify($product);
                // Reload to get shopify ID if synced
                $product->refresh();
            }

            return apiResponse(201, "Product created successfully", new ProductResource($product));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to create product: " . $e->getMessage());
        }
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, $id)
    {
        try {
            $product = Product::with(['owner', 'handler', 'category'])->findOrFail($id);

            $lang = $request->get('lang', 'en');
            $translate = $request->get('translation', false);

            if ($lang !== 'en' && !$request->has('translation')) {
                $translate = true;
            }

            $request->merge([
                'translation_lang' => $lang,
                'translation_enabled' => $translate,
                'view' => 'detaillist'
            ]);

            return apiResponse(200, "Product retrieved successfully", new ProductResource($product));
        } catch (\Exception $e) {
            return apiResponse(404, "Product not found");
        }
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(ProductRequest $request, $id, ShopifyService $shopifyService)
    {
        $product = Product::find($id);

        if (!$product) {
            return apiResponse(404, "Product not found");
        }

        try {
            $product->updateFromRequest($request);
            $product->load(['owner', 'handler', 'category']);
            $product->image_url = url($product->product_image);

            if ($request->boolean('sync_to_shopify')) {
                $shopifyService->syncProductToShopify($product);
                // Reload to get shopify ID if synced
                $product->refresh();
            }

            return apiResponse(200, "Product updated successfully", new ProductResource($product));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to update product: " . $e->getMessage());
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, $id, ShopifyService $shopifyService)
    {
        $product = Product::find($id);

        if (!$product) {
            return apiResponse(404, "Product not found");
        }

        // Check if we should delete from Shopify
        if ($request->boolean('delete_from_shopify') && $product->shopify_product_id) {
            $shopifyService->deleteProductFromShopify($product);
        }

        $product->delete();

        return apiResponse(200, "Product deleted successfully");
    }

    public function deleteProducts(Request $request, ShopifyService $shopifyService)
    {
        $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'integer'
        ]);

        if ($request->boolean('delete_from_shopify')) {
            $products = Product::whereIn('id', $request->ids)->get();
            foreach ($products as $product) {
                if ($product->shopify_product_id) {
                    $shopifyService->deleteProductFromShopify($product);
                }
            }
        }

        // Delete only products that exist (soft delete aware)
        $deletedCount = Product::whereIn('id', $request->ids)->delete();

        return apiResponse(200, "Products deleted successfully", ['deleted_count' => $deletedCount]);
    }

    public function syncToShopify(Request $request, $id, ShopifyService $shopifyService)
    {
        $product = Product::find($id);

        if (!$product) {
            return apiResponse(404, "Product not found");
        }

        $result = $shopifyService->syncProductToShopify($product);

        if ($result['success']) {
            return apiResponse(200, $result['message'], $result['data']);
        }

        return apiResponse(500, $result['message'], $result['error'] ?? null);
    }

    public function bulkSyncToShopify(Request $request, ShopifyService $shopifyService)
    {
        $productIds = $request->input('ids');

        $result = $shopifyService->bulkSyncProducts($productIds);

        return apiResponse(200, "Bulk sync completed", $result);
    }

    public function deleteFromShopify($id, ShopifyService $shopifyService)
    {
        $product = Product::find($id);

        if (!$product) {
            return apiResponse(404, "Product not found");
        }

        $result = $shopifyService->deleteProductFromShopify($product);

        if ($result['success']) {
            return apiResponse(200, $result['message']);
        }

        return apiResponse(500, $result['message'], $result['error'] ?? null);
    }
}

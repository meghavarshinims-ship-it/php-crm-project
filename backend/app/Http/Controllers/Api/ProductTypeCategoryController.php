<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductTypeCategoryRequest;
use App\Http\Resources\ProductTypeCategoryResource;
use App\Models\Tenant\ProductTypeCategory;
use Illuminate\Http\Request;

class ProductTypeCategoryController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $productTypeCategories = ProductTypeCategory::paginate($limit);

        $productTypeCategories = ProductTypeCategoryResource::collection($productTypeCategories);

        return apiResponse(200, "Product Type Categories retrived successfully", $productTypeCategories);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(ProductTypeCategoryRequest $request)
    {
        $productTypeCategory = ProductTypeCategory::createFromRequest($request);

        $productTypeCategory = new ProductTypeCategoryResource($productTypeCategory);

        return apiResponse(200, "Product Type Category saved successfully", $productTypeCategory);
    }

    /**
     * Display the specified resource.
     */
    public function show(ProductTypeCategory $productTypeCategory)
    {
        $productTypeCategory = new ProductTypeCategoryResource($productTypeCategory);

        return apiResponse(200, "Product Type Category retrived successfully", $productTypeCategory);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(ProductTypeCategoryRequest $request, ProductTypeCategory $productTypeCategory)
    {
        $productTypeCategory->updateFromRequest($request);

        $productTypeCategory = new ProductTypeCategoryResource($productTypeCategory);

        return apiResponse(200, "Product Type Category updated successfully", $productTypeCategory);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(ProductTypeCategory $productTypeCategory)
    {
        $productTypeCategory->delete();

        return apiResponse(200, "Product Type Category deleted successfully");
    }
    public function getPropertytype(Request $request)
    {
        $propertytype = ProductTypeCategory::select('id', 'name')->whereNull('deleted_at')->get();

        return apiResponse(200, "Property retrieved successfully", $propertytype);
    }
}

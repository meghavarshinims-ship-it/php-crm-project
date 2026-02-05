<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;
use Carbon\CarbonInterval;
use Auth;
use App\Models\Category;
use Illuminate\Support\Facades\Storage;

class CategoryController extends Controller
{
public function index(Request $request)
{
    $categories = Category::select('id', 'group', 'name')
        ->applyFilters($request->only('sort_by'))
        ->get();

    return apiResponse(200, "Categories fetched successfully", $categories);
}


    public function store(Request $request)
    {
        $validated = $request->validate([
            'group' => 'required|string',
            'name' => 'required|string|unique:categories,name',
        ]);

        $category = Category::create($validated);
        return apiResponse(200, "Category created", $category);
    }

    public function show(Category $category)
    {
        return apiResponse(200, "Category retrieved", $category);
    }

    public function update(Request $request, Category $category)
    {
        $validated = $request->validate([
            'group' => 'required|string',
            'name' => 'required|string|unique:categories,name,' . $category->id,
        ]);

        $category->update($validated);
        return apiResponse(200, "Category updated", $category);
    }

    public function destroy(Category $category)
    {
        $category->delete();
        return apiResponse(200, "Category deleted");
    }

}

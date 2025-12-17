<?php

namespace App\Http\Controllers\Api;

use App\Models\Tenant\GalleryCategory;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Exception;

class GalleryCategoryController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $query = GalleryCategory::query();

            $lang = $request->get('lang', 'en');
            $translate = $request->get('translation', true);
            // Filter by type if provided
            if ($request->has('type')) {
                $query->whereJsonContains('type', $request->type);
            }

            // Filter by is_default if provided
            if ($request->has('is_default')) {
                $query->where('is_default', $request->boolean('is_default'));
            }
            $limit = $request->has('limit') ? $request->limit : config('crm.limit');
            $categories = $query->paginate($limit);
            
            if ($translate) {
                $categories->getCollection()->transform(function ($category) use ($lang) {
                    
                    $category->name = \App\Helpers\DynamicTranslator::auto_translate(
                        $category->name,
                        $lang
                    );
                    if (is_array($category->type)) {
                        $category->type = array_map(function ($type) use ($lang) {
                            return \App\Helpers\DynamicTranslator::auto_translate(
                                str_replace('_', ' ', $type),
                                $lang
                            );
                        }, $category->type);
                    }
                    return $category;
                });
            }


            return apiResponse(200, "Gallery categories retrieved successfully.", $categories);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to retrieve gallery categories.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Store a newly created resource.
     */
    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate(GalleryCategory::rules());

            $category = GalleryCategory::create($validated);
            return apiResponse(201, "Gallery category created successfully.", $category);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors' => $e->errors()
            ], 422);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create gallery category.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Display the specified resource.
     */
    public function show($id): JsonResponse
    {
        try {
            $category = GalleryCategory::find($id);

            if (!$category) {
                return apiResponse(404, "Gallery category not found.");
            }
            return apiResponse(200, "Gallery category retrieved successfully.", $category);

        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to retrieve gallery category.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update the specified resource.
     */
    public function update(Request $request, $id): JsonResponse
    {
        try {
            $category = GalleryCategory::find($id);

            if (!$category) {
                return apiResponse(404, "Gallery category not found.");
            }

            $validated = $request->validate(GalleryCategory::rules($id));

            $category->update($validated);
            return apiResponse(200, "Gallery category updated successfully.",$category);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors' => $e->errors()
            ], 422);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update gallery category.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove the specified resource.
     */
    public function destroy($id): JsonResponse
    {
        try {
            $category = GalleryCategory::find($id);

            if (!$category) {
                return apiResponse(404, "Gallery category not found.");
            }

            if ($category->is_default) {
                return apiResponse(422, "Default categories cannot be deleted.");
            }

            $category->delete();
            return apiResponse(200, "Gallery category deleted successfully.");

        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete gallery category.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get categories by type
     */
    public function getByType($type): JsonResponse
    {
        try {
            $validTypes = ['community', 'home_design', 'model_home'];
            
            if (!in_array($type, $validTypes)) {
                return apiResponse(422, 'Invalid type. Must be one of: ' . implode(', ', $validTypes));
            }

            $categories = GalleryCategory::whereJsonContains('type', $type)->get();
            return apiResponse(200, "Gallery categories of type {$type} retrieved successfully.",$categories);

        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to retrieve gallery categories by type.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Mark category as default
     */
    public function markAsDefault($id): JsonResponse
    {
        try {
            $category = GalleryCategory::find($id);

            if (!$category) {
                return apiResponse(404, "Gallery category not found.");
            }

            $category->update(['is_default' => true]);
            return apiResponse(200, "Gallery category marked as default successfully.", $category);

        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to mark gallery category as default.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Mark category as non-default
     */
    public function markAsNonDefault($id): JsonResponse
    {
        try {
            $category = GalleryCategory::find($id);

            if (!$category) {
                return apiResponse(404, "Gallery category not found.");
            }

            $category->update(['is_default' => false]);
            return apiResponse(200, "Gallery category marked as non-default successfully.",$category);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to mark gallery category as non-default.',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
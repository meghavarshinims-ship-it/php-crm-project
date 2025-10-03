<?php

namespace App\Http\Controllers\Api;

use App\Models\Tenant\ModelHome;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

use Illuminate\Support\Facades\DB as FacadesDB;
use Illuminate\Support\Facades\Log;

class ModelHomeFileController extends Controller
{
    public function index(ModelHome $modelhome, Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        // Join with gallery_categories to get category name
        $filesQuery = $modelhome->files()
            ->leftJoin('gallery_categories', function ($join) {
                $join->on(
                    FacadesDB::raw("CAST(JSON_UNQUOTE(JSON_EXTRACT(media.custom_properties, '$.category')) AS UNSIGNED)"),
                    '=',
                    'gallery_categories.id'
                );
            })
            ->select('media.*', 'gallery_categories.name as category_name')
            ->orderByRaw("
            CAST(JSON_UNQUOTE(JSON_EXTRACT(media.custom_properties, '$.category')) AS UNSIGNED) ASC,
            CAST(JSON_UNQUOTE(JSON_EXTRACT(media.custom_properties, '$.sort_order')) AS UNSIGNED) ASC
        ");

        // Handle 'all' limit
        if ($limit === 'all') {
            $files = $filesQuery->get()->map(function ($media) {
                return [
                    'id' => $media->id,
                    'title' => $media->getCustomProperty('title'),
                    'category' => $media->category_name, // Use category name instead of ID
                    'category_id' => $media->getCustomProperty('category'), // Keep ID if needed
                    'sort_order' => $media->getCustomProperty('sort_order'),
                    'is_online' => $media->getCustomProperty('is_online'),
                    'file_name' => $media->file_name,
                    'file_url' => $media->getUrl(),
                    'created_at' => $media->created_at,
                    'updated_at' => $media->updated_at,
                ];
            });

            return apiResponse(200, "Model Home Files retrieved successfully", [
                'data' => $files,
                'meta' => [
                    'current_page' => 1,
                    'last_page' => 1,
                    'per_page' => $files->count(),
                    'total' => $files->count(),
                ],
                'links' => [
                    [
                        'url' => null,
                        'label' => '&laquo; Previous',
                        'page' => null,
                        'active' => false
                    ],
                    [
                        'url' => request()->fullUrl(),
                        'label' => '1',
                        'page' => 1,
                        'active' => true
                    ],
                    [
                        'url' => null,
                        'label' => 'Next &raquo;',
                        'page' => null,
                        'active' => false
                    ]
                ]
            ]);
        }

        // Paginate for limited results
        $filesPaginated = $filesQuery->paginate($limit);

        // Set the custom path for pagination URLs
        $filesPaginated->withPath(request()->url());

        $files = $filesPaginated->getCollection()->map(function ($media) {
            return [
                'id' => $media->id,
                'title' => $media->getCustomProperty('title'),
                'category' => $media->category_name, // Use category name instead of ID
                'category_id' => $media->getCustomProperty('category'), // Keep ID if needed
                'sort_order' => $media->getCustomProperty('sort_order'),
                'is_online' => $media->getCustomProperty('is_online'),
                'file_name' => $media->file_name,
                'file_url' => $media->getUrl(),
                'created_at' => $media->created_at,
                'updated_at' => $media->updated_at,
            ];
        });

        // Generate proper pagination links
        $links = [];

        // Previous link
        $links[] = [
            'url' => $filesPaginated->previousPageUrl(),
            'label' => '&laquo; Previous',
            'page' => $filesPaginated->currentPage() > 1 ? $filesPaginated->currentPage() - 1 : null,
            'active' => false
        ];

        // Page links
        for ($page = 1; $page <= $filesPaginated->lastPage(); $page++) {
            $links[] = [
                'url' => $filesPaginated->url($page),
                'label' => (string) $page,
                'page' => $page,
                'active' => $page === $filesPaginated->currentPage()
            ];
        }

        // Next link
        $links[] = [
            'url' => $filesPaginated->nextPageUrl(),
            'label' => 'Next &raquo;',
            'page' => $filesPaginated->currentPage() < $filesPaginated->lastPage() ? $filesPaginated->currentPage() + 1 : null,
            'active' => false
        ];

        return apiResponse(200, "Model Home Files retrieved successfully", [
            'data' => $files,
            'meta' => [
                'current_page' => $filesPaginated->currentPage(),
                'last_page' => $filesPaginated->lastPage(),
                'per_page' => $filesPaginated->perPage(),
                'total' => $filesPaginated->total(),
            ],
            'links' => $links
        ]);
    }
    public function store(Request $request, ModelHome $modelhome)
    {
        $request->validate([
            'title' => 'required|string',
            'category' => 'required|string',
            'files.*' => 'required|file|max:10240', // validate each file
            'is_online' => 'boolean',
        ]);

        $uploadedMedia = [];

    
        foreach ($request->file('files') as $file) {
            // Determine sort order for this category
            $maxSort = $modelhome->files()
                ->where('custom_properties->category', $request->category)
                ->max('custom_properties->sort_order');

            $sortOrder = $maxSort ? $maxSort + 1 : 1;

            // Add media from each uploaded file
            $media = $modelhome
                ->addMedia($file)
                ->toMediaCollection('model_homes_files');

            $media->setCustomProperty('title', $request->title);
            $media->setCustomProperty('category', $request->category);
            $media->setCustomProperty('sort_order', $sortOrder);
            $media->setCustomProperty('is_online', $request->is_online ?? true);
            $media->save();

            $uploadedMedia[] = $media;
          //  Log::info($media);
        }

        return apiResponse(201, "Model Home Files stored successfully", $uploadedMedia);
    }

    public function show(ModelHome $modelhome, $fileId)
    {
        $media = $modelhome->files()->findOrFail($fileId);

        $fileData = [
            'id' => $media->id,
            'title' => $media->getCustomProperty('title'),
            'category' => $media->getCustomProperty('category'),
            'sort_order' => $media->getCustomProperty('sort_order'),
            'is_online' => $media->getCustomProperty('is_online'),
            'file_name' => $media->file_name,
            'file_url' => $media->getUrl(),
            'created_at' => $media->created_at,
            'updated_at' => $media->updated_at,
        ];

        return apiResponse(200, "Model Home File retrieved successfully", $fileData);
    }

    public function update(Request $request, ModelHome $modelhome, $fileId)
    {
        $media = $modelhome->files()->findOrFail($fileId);

        $request->validate([
            'title' => 'sometimes|string',
            'category' => 'sometimes|string',
            'sort_order' => 'nullable|integer|min:1',
            'is_online' => 'boolean',
            'files' => 'nullable|array',
            'files.*' => 'file|max:10240',
        ]);

        // Store old category before potential update
        $oldCategory = $media->getCustomProperty('category');
        $newCategory = $request->has('category') ? $request->category : $oldCategory;

        // Handle file upload
        if ($request->hasFile('files') && count($request->file('files')) > 0) {
            $file = $request->file('files')[0];
            $media->delete();
            $media = $modelhome->addMedia($file)->toMediaCollection('model_homes_files');
        }

        // Update custom properties
        if ($request->has('title'))
            $media->setCustomProperty('title', $request->title);
        if ($request->has('category'))
            $media->setCustomProperty('category', $request->category);
        if ($request->has('is_online'))
            $media->setCustomProperty('is_online', $request->is_online);

        // Handle category change and sort order update
        $categoryChanged = $request->has('category') && $oldCategory != $newCategory;
        $sortOrderChanged = $request->filled('sort_order');

        if ($categoryChanged || $sortOrderChanged) {
            // If category changed, we need to update both old and new categories
            if ($categoryChanged) {
                // 1. Reorder files in the OLD category (remove the current file)
                $this->reorderCategoryFiles($modelhome, $oldCategory, $media->id);

                // 2. Reorder files in the NEW category (add the current file)
                $newSort = $request->filled('sort_order') ? $request->sort_order : $this->getNextSortOrder($modelhome, $newCategory);
                $this->reorderCategoryFiles($modelhome, $newCategory, null, $newSort);

                $media->setCustomProperty('sort_order', $newSort);
            }
            // If only sort order changed within the same category
            elseif ($sortOrderChanged) {
                $newSort = $request->sort_order;
                $this->reorderCategoryFiles($modelhome, $newCategory, $media->id, $newSort);
                $media->setCustomProperty('sort_order', $newSort);
            }
        }

        $media->save();

        $fileData = [
            'id' => $media->id,
            'title' => $media->getCustomProperty('title'),
            'category' => $media->getCustomProperty('category'),
            'sort_order' => $media->getCustomProperty('sort_order'),
            'is_online' => $media->getCustomProperty('is_online'),
            'file_name' => $media->file_name,
            'file_url' => $media->getUrl(),
            'created_at' => $media->created_at,
            'updated_at' => $media->updated_at,
        ];

        return apiResponse(200, "Model Home File updated successfully", $fileData);
    }

    /**
     * Reorder files in a category when a file is added, removed, or moved
     */
    private function reorderCategoryFiles(ModelHome $modelhome, $category, $excludeFileId = null, $newPosition = null)
    {
        // Get all files in the category, excluding the file being moved (if any)
        $files = $modelhome->files()
            ->where('custom_properties->category', $category)
            ->when($excludeFileId, function ($query) use ($excludeFileId) {
                return $query->where('id', '!=', $excludeFileId);
            })
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
            ->get();

        $currentSort = 1;

        foreach ($files as $file) {
            // If we reached the position where the new file should be inserted
            if ($newPosition !== null && $currentSort == $newPosition) {
                $currentSort++; // Skip this position for the new file
            }

            $file->setCustomProperty('sort_order', $currentSort);
            $file->save();
            $currentSort++;
        }
    }

    /**
     * Get the next available sort order for a new file in a category
     */
    private function getNextSortOrder(ModelHome $modelhome, $category)
    {
        $maxSort = $modelhome->files()
            ->where('custom_properties->category', $category)
            ->max('custom_properties->sort_order');

        return $maxSort ? $maxSort + 1 : 1;
    }

    public function destroy(ModelHome $modelhome, $fileId)
    {
        $media = $modelhome->files()->findOrFail($fileId);
        $category = $media->getCustomProperty('category');
        $media->delete();

        $siblings = $modelhome->files()
            ->where('custom_properties->category', $category)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
            ->get();

        $current = 1;
        foreach ($siblings as $sibling) {
            $sibling->setCustomProperty('sort_order', $current);
            $sibling->save();
            $current++;
        }

        return apiResponse(204, "Model Home File deleted successfully");
    }

    public function toggleOnline(Request $request, ModelHome $modelhome, $fileId)
    {
        $request->validate([
            'is_online' => 'required|boolean',
        ]);

        $media = $modelhome->files()->findOrFail($fileId);
        $media->setCustomProperty('is_online', $request->is_online);
        $media->save();

        $fileData = [
            'id' => $media->id,
            'title' => $media->getCustomProperty('title'),
            'category' => $media->getCustomProperty('category'),
            'sort_order' => $media->getCustomProperty('sort_order'),
            'is_online' => $media->getCustomProperty('is_online'),
            'file_name' => $media->file_name,
            'file_url' => $media->getUrl(),
            'created_at' => $media->created_at,
            'updated_at' => $media->updated_at,
        ];

        return apiResponse(200, "Status changed successfully", $fileData);
    }

    public function updateSortOrder(Request $request, ModelHome $modelhome, $fileId)
    {
        $request->validate([
            'sort_order' => 'required|integer|min:1',
        ]);

        $media = $modelhome->files()->findOrFail($fileId);
        $category = $media->getCustomProperty('category');
        $newSort = $request->sort_order;

        $siblings = $modelhome->files()
            ->where('custom_properties->category', $category)
            ->where('id', '!=', $media->id)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
            ->get();

        $current = 1;
        foreach ($siblings as $sibling) {
            if ($current == $newSort)
                $current++;
            $sibling->setCustomProperty('sort_order', $current);
            $sibling->save();
            $current++;
        }

        $media->setCustomProperty('sort_order', $newSort);
        $media->save();

        $fileData = [
            'id' => $media->id,
            'title' => $media->getCustomProperty('title'),
            'category' => $media->getCustomProperty('category'),
            'sort_order' => $media->getCustomProperty('sort_order'),
            'is_online' => $media->getCustomProperty('is_online'),
            'file_name' => $media->file_name,
            'file_url' => $media->getUrl(),
            'created_at' => $media->created_at,
            'updated_at' => $media->updated_at,
        ];

        return apiResponse(200, "File Order sorted successfully", $fileData);
    }
}

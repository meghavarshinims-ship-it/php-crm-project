<?php

namespace App\Http\Controllers\Api;

use App\Models\Tenant\HomeDesign;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB as FacadesDB;

class HomeDesignFileController extends Controller
{
    public function index(HomeDesign $homeDesign, Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        // Join with gallery_categories to get category name
        $filesQuery = $homeDesign->files()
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
                    'category' => $media->category_name,
                    'category_id' => $media->getCustomProperty('category'),
                    'sort_order' => $media->getCustomProperty('sort_order'),
                    'is_online' => $media->getCustomProperty('is_online'),
                    'file_name' => $media->file_name,
                    'file_url' => $media->getUrl(),
                    'created_at' => $media->created_at,
                    'updated_at' => $media->updated_at,
                ];
            });

            return apiResponse(200, "Home Design Files retrieved successfully", [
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
        $filesPaginated->withPath(request()->url());

        $files = $filesPaginated->getCollection()->map(function ($media) {
            return [
                'id' => $media->id,
                'title' => $media->getCustomProperty('title'),
                'category' => $media->category_name,
                'category_id' => $media->getCustomProperty('category'),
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

        return apiResponse(200, "Home Design Files retrieved successfully", [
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

    public function store(Request $request, HomeDesign $homeDesign)
    {
        $request->validate([
            'title' => 'required|string',
            'category' => 'required|string',
            'files.*' => 'required|file|max:10240',
            'is_online' => 'boolean',
        ]);

        $uploadedMedia = [];

        foreach ($request->file('files') as $file) {
            // Get all files in this category to determine proper sort order
            $existingFiles = $homeDesign->files()
                ->where('custom_properties->category', $request->category)
                ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
                ->get();

            // If no existing files, start with 1
            if ($existingFiles->isEmpty()) {
                $sortOrder = 1;
            } else {
                // Get the maximum sort order and increment by 1
                $maxSort = $existingFiles->max(function ($media) {
                    return (int) $media->getCustomProperty('sort_order');
                });
                $sortOrder = $maxSort + 1;
            }

            // Add media from each uploaded file
            $media = $homeDesign
                ->addMedia($file)
                ->toMediaCollection('home_design_files');

            $media->setCustomProperty('title', $request->title);
            $media->setCustomProperty('category', $request->category);
            $media->setCustomProperty('sort_order', $sortOrder);
            $media->setCustomProperty('is_online', $request->is_online ?? true);
            $media->save();

            $uploadedMedia[] = $media;
        }

        return apiResponse(201, "Home Design Files stored successfully", $uploadedMedia);
    }

    public function show(HomeDesign $homeDesign, $fileId)
    {
        $media = $homeDesign->files()->findOrFail($fileId);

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

        return apiResponse(200, "Home Design File retrieved successfully", $fileData);
    }

    public function update(Request $request, HomeDesign $homeDesign, $fileId)
    {
        $media = $homeDesign->files()->findOrFail($fileId);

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
            $media = $homeDesign->addMedia($file)->toMediaCollection('home_design_files');
            
            // Re-set the old properties since they were deleted with the media
            if ($request->has('title'))
                $media->setCustomProperty('title', $request->title);
            if ($request->has('category'))
                $media->setCustomProperty('category', $request->category);
            if ($request->has('is_online'))
                $media->setCustomProperty('is_online', $request->is_online);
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
            //$newSort = $request->filled('sort_order') ? max(1, (int) $request->sort_order) : $this->getNextSortOrder($homeDesign, $newCategory);
            $newSort = max(1, (int) $request->sort_order);
            // If category changed, reorder both old and new categories
            if ($categoryChanged) {
                // Reorder OLD category (remove current file)
                $this->reorderCategoryFiles($homeDesign, $oldCategory);
                
                // Reorder NEW category (add current file with new sort order)
                $this->reorderCategoryFiles($homeDesign, $newCategory, $media->id, $newSort);
            } 
            // If only sort order changed within same category
            else {
                $this->reorderCategoryFiles($homeDesign, $newCategory, $media->id, $newSort);
            }

            $media->setCustomProperty('sort_order', $newSort);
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

        return apiResponse(200, "Home Design File updated successfully", $fileData);
    }

    /**
     * Reorder files in a category with proper sequential numbering
     */
    private function reorderCategoryFiles(HomeDesign $homeDesign, $category, $includeFileId = null, $includeFileSort = null)
    {
        // Get all files in the category, including the file being moved if specified
        $files = $homeDesign->files()
            ->where('custom_properties->category', $category)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
            ->get();

        // If we're including a specific file with a specific sort order
        if ($includeFileId && $includeFileSort !== null) {
            // Remove the file from its current position and reinsert at new position
            $files = $files->filter(function ($file) use ($includeFileId) {
                return $file->id != $includeFileId;
            });
        }
        $totalSiblings = $files->count();
        if ($includeFileSort > $totalSiblings + 1) {
            $includeFileSort = $totalSiblings + 1;
        }
        // Re-index all files with sequential order starting from 1
        $currentSort = 1;
        foreach ($files as $file) {
            // If we reached the position where the included file should be inserted
            if ($includeFileSort !== null && $currentSort == $includeFileSort) {
                $currentSort++; // Skip this position for the included file
            }
            
            $file->setCustomProperty('sort_order', $currentSort);
            $file->save();
            $currentSort++;
        }

        // If we have an included file, set its sort order
        if ($includeFileId && $includeFileSort !== null) {
            $includedFile = $homeDesign->files()->find($includeFileId);
            if ($includedFile) {
                // If the requested sort is larger than total files + 1, set to last position
                $finalSort = $includeFileSort;
                $totalFiles = $files->count() + 1; // +1 for the included file
                if ($includeFileSort > $totalFiles) {
                    $finalSort = $totalFiles;
                }
                
                $includedFile->setCustomProperty('sort_order', $finalSort);
                $includedFile->save();
            }
        }
    }

    /**
     * Get the next available sort order for a new file in a category
     */
    private function getNextSortOrder(HomeDesign $homeDesign, $category)
    {
        $maxSort = $homeDesign->files()
            ->where('custom_properties->category', $category)
            ->max('custom_properties->sort_order');

        return $maxSort ? $maxSort + 1 : 1;
    }

    public function destroy(HomeDesign $homeDesign, $fileId)
    {
        $media = $homeDesign->files()->findOrFail($fileId);
        $category = $media->getCustomProperty('category');
        $media->delete();

        // Reorder remaining files in the category
        $this->reorderCategoryFiles($homeDesign, $category);

        return apiResponse(204, "Home Design File deleted successfully");
    }

    public function toggleOnline(Request $request, HomeDesign $homeDesign, $fileId)
    {
        $request->validate([
            'is_online' => 'required|boolean',
        ]);

        $media = $homeDesign->files()->findOrFail($fileId);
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

    public function updateSortOrder(Request $request, HomeDesign $homeDesign, $fileId)
    {
        $request->validate([
            'sort_order' => 'required|integer|min:1',
        ]);

        $media = $homeDesign->files()->findOrFail($fileId);
        $category = $media->getCustomProperty('category');
        $newSort = max(1, (int) $request->sort_order);

        // Use the centralized reordering method
        $this->reorderCategoryFiles($homeDesign, $category, $media->id, $newSort);

        // Refresh the media instance to get updated data
        $media = $homeDesign->files()->find($fileId);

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
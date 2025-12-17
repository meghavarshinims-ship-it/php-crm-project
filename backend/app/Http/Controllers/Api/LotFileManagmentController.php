<?php

namespace App\Http\Controllers\Api;

use App\Models\Tenant\Lot;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB as FacadesDB;
use App\Helpers\DynamicTranslator;

class LotFileManagmentController extends Controller
{
    public function index(Lot $lot, Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $lang = $request->get('lang', 'en');
        // Join with gallery_categories to get category name
        $filesQuery = $lot->files()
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
            $files = $filesQuery->get()->map(function ($media) use ($lang) {
                return [
                    'id' => $media->id,
                    'title' =>  DynamicTranslator::auto_translate($media->getCustomProperty('title'), $lang),
                    'category' =>  DynamicTranslator::auto_translate($media->category_name, $lang),
                    'category_id' => $media->getCustomProperty('category'),
                    'sort_order' => $media->getCustomProperty('sort_order'),
                    'is_online' => $media->getCustomProperty('is_online'),
                    'file_name' => $media->file_name,
                    'file_url' => $media->getUrl(),
                    'created_at' => $media->created_at,
                    'updated_at' => $media->updated_at,
                ];
            });

            return apiResponse(200, "Lot Files retrieved successfully", [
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

        $files = $filesPaginated->getCollection()->map(function ($media) use ($lang) {
            return [
                'id' => $media->id,
                'title' => DynamicTranslator::auto_translate($media->getCustomProperty('title'), $lang),
                'category' => DynamicTranslator::auto_translate($media->category_name, $lang),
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

        return apiResponse(200, "Lot Files retrieved successfully", [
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

    public function store(Request $request, Lot $lot)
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
            $existingFiles = $lot->files()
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
            $media = $lot
                ->addMedia($file)
                ->toMediaCollection('lot_image');

            $media->setCustomProperty('title', $request->title);
            $media->setCustomProperty('category', $request->category);
            $media->setCustomProperty('sort_order', $sortOrder);
            $media->setCustomProperty('is_online', $request->is_online ?? true);
            $media->save();

            $uploadedMedia[] = $media;
        }

        return apiResponse(201, "Lot Files stored successfully", $uploadedMedia);
    }

    public function show(Lot $lot, $fileId)
    {
        $media = $lot->files()->findOrFail($fileId);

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

        return apiResponse(200, "Lot File retrieved successfully", $fileData);
    }

    public function update(Request $request, Lot $lot, $fileId)
    {
        $media = $lot->files()->findOrFail($fileId);
        $oldCategory = $media->getCustomProperty('category');
        
        $request->validate([
            'title' => 'sometimes|string',
            'category' => 'sometimes|string',
            'sort_order' => 'nullable|integer|min:1',
            'is_online' => 'boolean',
            'files' => 'nullable|array',
            'files.*' => 'file|max:10240',
        ]);
    
        // If file replaced
        if ($request->hasFile('files') && count($request->file('files')) > 0) {
            $file = $request->file('files')[0];
            $media->delete();
            $media = $lot->addMedia($file)->toMediaCollection('lot_image');
            
            // Restore properties after file replacement
            $media->setCustomProperty('title', $request->title ?? $media->getCustomProperty('title'));
            $media->setCustomProperty('category', $request->category ?? $oldCategory);
            $media->setCustomProperty('is_online', $request->is_online ?? $media->getCustomProperty('is_online'));
            $media->setCustomProperty('sort_order', $request->sort_order ?? $media->getCustomProperty('sort_order'));
        }
    
        // Store whether category is being changed
        $isCategoryChanged = $request->has('category') && $request->category != $oldCategory;
        $newCategory = $request->has('category') ? $request->category : $oldCategory;
    
        // Update basic properties
        if ($request->has('title')) $media->setCustomProperty('title', $request->title);
        if ($request->has('is_online')) $media->setCustomProperty('is_online', $request->is_online);
        $newPosition="";
        // Handle category change
        if ($isCategoryChanged) {
            // Remove from old category and reorder it
            $this->removeFileAndReorderCategory($lot, $oldCategory, $media->id);
            
            // Update the category property
            $media->setCustomProperty('category', $newCategory);
            
            // Handle sort order for new category
            if ($request->filled('sort_order')) {
                $maxSort = $this->getMaxSortOrder($lot, $newCategory);
                $newSort = min(max(1, (int) $request->sort_order), $maxSort + 1);
                $newPosition = $this->insertFileIntoCategory($lot, $newCategory, $media->id, $newSort);
            } else {
                // Add to end of new category
                $lastSort = $this->getLastSortOrder($lot, $newCategory);
                $media->setCustomProperty('sort_order', $lastSort + 1);
            }
        }
        // Handle sort order change within same category
        else if ($request->filled('sort_order')) {
            $maxSort = $this->getMaxSortOrder($lot, $oldCategory);
            $newSort = min(max(1, (int) $request->sort_order), $maxSort);
            $currentSort = (int) $media->getCustomProperty('sort_order');
            
            // Only reorder if sort order actually changed
            if ($newSort != $currentSort) {
                $this->reorderCategoryWithFile($lot, $oldCategory, $media->id, $newSort);
            }
        }
        if($newPosition){
            $media->setCustomProperty('sort_order', $newPosition);
        }
        $media->save();
    
        return apiResponse(200, "Lot File updated successfully", $media);
    }
    
    // Helper method to reorder category with file at new position (same category)
    private function reorderCategoryWithFile(Lot $lot, $category, $fileId, $newPosition)
    {
        // Get all files in the category including the one we're moving
        $allFiles = $lot->files()
            ->where('custom_properties->category', $category)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
            ->get();
    
        // Remove the file we're moving from the collection
        $otherFiles = $allFiles->filter(function ($file) use ($fileId) {
            return $file->id != $fileId;
        });
    
        $maxPosition = $otherFiles->count() + 1;
        $newPosition = min($newPosition, $maxPosition);
    
        $current = 1;
        foreach ($otherFiles as $file) {
            if ($current == $newPosition) {
                $current++; // Make space for the moved file
            }
            $file->setCustomProperty('sort_order', $current);
            $file->save();
            $current++;
        }
    
        // Update the target file
        $targetFile = $lot->files()->find($fileId);
        if ($targetFile) {
            $targetFile->setCustomProperty('sort_order', $newPosition);
            $targetFile->save();
        }
    }
    
    // Helper method to remove a file from category and reorder the remaining files
    private function removeFileAndReorderCategory(Lot $lot, $category, $fileId)
    {
        $files = $lot->files()
            ->where('custom_properties->category', $category)
            ->where('id', '!=', $fileId)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
            ->get();
    
        $current = 1;
        foreach ($files as $file) {
            $file->setCustomProperty('sort_order', $current);
            $file->save();
            $current++;
        }
    }
    
    // Helper method to insert a file into a category at specific position
    private function insertFileIntoCategory(Lot $lot, $category, $fileId, $newPosition)
    {
        $files = $lot->files()
            ->where('custom_properties->category', $category)
            ->where('id', '!=', $fileId)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
            ->get();
    
        $maxPosition = $files->count() + 1;
        $newPosition = min($newPosition, $maxPosition);
    
        $current = 1;
        foreach ($files as $file) {
            if ($current == $newPosition) {
                $current++; // Skip the position where new file will be inserted
            }
            $file->setCustomProperty('sort_order', $current);
            $file->save();
            $current++;
        }
    
        // Update the target file's sort order
        $targetFile = $lot->files()->find($fileId);
        if ($targetFile) {
            $targetFile->setCustomProperty('sort_order', $newPosition);
            $targetFile->save();
        }
        return $newPosition;
    }
    
    // Helper method to get the last sort order in a category
    private function getLastSortOrder(Lot $lot, $category)
    {
        $lastFile = $lot->files()
            ->where('custom_properties->category', $category)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED) DESC")
            ->first();
    
        return $lastFile ? (int) $lastFile->getCustomProperty('sort_order') : 0;
    }
    
    // Helper method to get the maximum possible sort order in a category (total files count)
    private function getMaxSortOrder(Lot $lot, $category)
    {
        return $lot->files()
            ->where('custom_properties->category', $category)
            ->count();
    }    

    // Delete file
    public function destroy(Lot $lot, $fileId)
    {
        $media = $lot->files()->findOrFail($fileId);
        $category = $media->getCustomProperty('category');
        $sortOrder = $media->getCustomProperty('sort_order');
        $media->delete();

        // Rearrange sort order for remaining
        $siblings = $lot->files()
            ->where('custom_properties->category', $category)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
            ->get();

        $current = 1;
        foreach ($siblings as $sibling) {
            $sibling->setCustomProperty('sort_order', $current);
            $sibling->save();
            $current++;
        }

        return apiResponse(204, "Lot File deleted successfully", $media);
    }

    public function toggleOnline(Request $request, Lot $lot, $fileId)
    {
        $request->validate([
            'is_online' => 'required|boolean',
        ]);

        $media = $lot->files()->findOrFail($fileId);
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

    public function updateSortOrder(Request $request, Lot $lot, $fileId)
    {
        $request->validate([
            'sort_order' => 'required|integer|min:1',
            'category' => 'sometimes|string',
        ]);
    
        $media = $lot->files()->findOrFail($fileId);
        $oldCategory = $media->getCustomProperty('category');
        $currentSort = (int) $media->getCustomProperty('sort_order');
    
        // Handle category change if provided
        if ($request->has('category') && $request->category != $oldCategory) {
            $newCategory = $request->category;
            $maxSort = $this->getMaxSortOrder($lot, $newCategory);
            $newSort = min(max(1, (int) $request->sort_order), $maxSort + 1);
            
            // Remove from old category and reorder it
            $this->removeFileAndReorderCategory($lot, $oldCategory, $media->id);
            
            // Update category and insert into new category
            $media->setCustomProperty('category', $newCategory);
            $this->insertFileIntoCategory($lot, $newCategory, $media->id, $newSort);
        } else {
            // Same category - validate sort order doesn't exceed max
            $maxSort = $this->getMaxSortOrder($lot, $oldCategory);
            $newSort = min(max(1, (int) $request->sort_order), $maxSort);
            
            // Only reorder if sort order actually changed
            if ($newSort != $currentSort) {
                $this->reorderCategoryWithFile($lot, $oldCategory, $media->id, $newSort);
            }
        }
    
        $media->save();
    
        return apiResponse(200, "File Order sorted successfully", $media);
    }
}
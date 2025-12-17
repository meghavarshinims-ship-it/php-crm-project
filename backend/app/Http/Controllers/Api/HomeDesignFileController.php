<?php

namespace App\Http\Controllers\Api;

use App\Models\Tenant\HomeDesign;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB as FacadesDB;
use App\Helpers\DynamicTranslator;
use Illuminate\Support\Facades\Log;
class HomeDesignFileController extends Controller
{
    public function index(HomeDesign $homeDesign, Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $request->merge([
            'translation' => true,
            'lang' => $request->get('lang', 'en'),
        ]);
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

        if ($limit === 'all') {
            $files = $filesQuery->get()->map(function ($media) {
                return $this->formatMedia($media);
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
                    ['url' => null, 'label' => '&laquo; Previous', 'page' => null, 'active' => false],
                    ['url' => request()->fullUrl(), 'label' => '1', 'page' => 1, 'active' => true],
                    ['url' => null, 'label' => 'Next &raquo;', 'page' => null, 'active' => false]
                ]
            ]);
        }

        $filesPaginated = $filesQuery->paginate($limit);
        $filesPaginated->withPath(request()->url());

        $files = $filesPaginated->getCollection()->map(function ($media) {
            return $this->formatMedia($media);
        });

        $links = [];

        $links[] = [
            'url' => $filesPaginated->previousPageUrl(),
            'label' => '&laquo; Previous',
            'page' => $filesPaginated->currentPage() > 1 ? $filesPaginated->currentPage() - 1 : null,
            'active' => false
        ];

        for ($page = 1; $page <= $filesPaginated->lastPage(); $page++) {
            $links[] = [
                'url' => $filesPaginated->url($page),
                'label' => (string) $page,
                'page' => $page,
                'active' => $page === $filesPaginated->currentPage()
            ];
        }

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
        return apiResponse(200, "Home Design File retrieved successfully", $this->formatMedia($media));
    }

    public function update(Request $request, HomeDesign $homeDesign, $fileId)
    {
        $media = $homeDesign->files()->findOrFail($fileId);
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
            $media = $homeDesign->addMedia($file)->toMediaCollection('home_design_files');
            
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
            $this->removeFileAndReorderCategory($homeDesign, $oldCategory, $media->id);
            
            // Update the category property
            $media->setCustomProperty('category', $newCategory);
            
            // Handle sort order for new category
            if ($request->filled('sort_order')) {
                $maxSort = $this->getMaxSortOrder($homeDesign, $newCategory);
                $newSort = min(max(1, (int) $request->sort_order), $maxSort + 1);
                $newPosition = $this->insertFileIntoCategory($homeDesign, $newCategory, $media->id, $newSort);
            } else {
                // Add to end of new category
                $lastSort = $this->getLastSortOrder($homeDesign, $newCategory);
                $media->setCustomProperty('sort_order', $lastSort + 1);
            }
        }
        // Handle sort order change within same category
        else if ($request->filled('sort_order')) {
            $maxSort = $this->getMaxSortOrder($homeDesign, $oldCategory);
            $newSort = min(max(1, (int) $request->sort_order), $maxSort);
            $currentSort = (int) $media->getCustomProperty('sort_order');
            
            // Only reorder if sort order actually changed
            if ($newSort != $currentSort) {
                $this->reorderCategoryWithFile($homeDesign, $oldCategory, $media->id, $newSort);
            }
        }
        if($newPosition){
            $media->setCustomProperty('sort_order', $newPosition);
        }
        
        $media->save();
    
        return apiResponse(200, "HomeDesign File updated successfully", $media);
    }
    
    // Helper method to reorder category with file at new position (same category)
    private function reorderCategoryWithFile(HomeDesign $homeDesign, $category, $fileId, $newPosition)
    {
        // Get all files in the category including the one we're moving
        $allFiles = $homeDesign->files()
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
        $targetFile = $homeDesign->files()->find($fileId);
        if ($targetFile) {
            $targetFile->setCustomProperty('sort_order', $newPosition);
            $targetFile->save();
        }
    }
    
    // Helper method to remove a file from category and reorder the remaining files
    private function removeFileAndReorderCategory(HomeDesign $homeDesign, $category, $fileId)
    {
        $files = $homeDesign->files()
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
    private function insertFileIntoCategory(HomeDesign $homeDesign, $category, $fileId, $newPosition)
    {
        $files = $homeDesign->files()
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
        $targetFile = $homeDesign->files()->find($fileId);
        if ($targetFile) {
            $targetFile->setCustomProperty('sort_order', $newPosition);
            $targetFile->save();
        }
        return $newPosition;
    }
    
    // Helper method to get the last sort order in a category
    private function getLastSortOrder(HomeDesign $homeDesign, $category)
    {
        $lastFile = $homeDesign->files()
            ->where('custom_properties->category', $category)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED) DESC")
            ->first();
    
        return $lastFile ? (int) $lastFile->getCustomProperty('sort_order') : 0;
    }
    
    // Helper method to get the maximum possible sort order in a category (total files count)
    private function getMaxSortOrder(HomeDesign $homeDesign, $category)
    {
        return $homeDesign->files()
            ->where('custom_properties->category', $category)
            ->count();
    }   

    // Delete file
    public function destroy(HomeDesign $homeDesign, $fileId)
    {
        $media = $homeDesign->files()->findOrFail($fileId);
        $category = $media->getCustomProperty('category');
        $sortOrder = $media->getCustomProperty('sort_order');
        $media->delete();

        // Rearrange sort order for remaining
        $siblings = $homeDesign->files()
            ->where('custom_properties->category', $category)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
            ->get();

        $current = 1;
        foreach ($siblings as $sibling) {
            $sibling->setCustomProperty('sort_order', $current);
            $sibling->save();
            $current++;
        }

        return apiResponse(204, "HomeDesign File deleted successfully", $media);
    }

    public function toggleOnline(Request $request, HomeDesign $homeDesign, $fileId)
    {
        $request->validate([
            'is_online' => 'required|boolean',
        ]);

        $media = $homeDesign->files()->findOrFail($fileId);
        $media->setCustomProperty('is_online', $request->is_online);
        $media->save();

        return apiResponse(200, "Status changed successfully", $this->formatMedia($media));
    }

    public function updateSortOrder(Request $request, HomeDesign $homeDesign, $fileId)
    {
        $request->validate([
            'sort_order' => 'required|integer|min:1',
            'category' => 'sometimes|string',
        ]);
    
        $media = $homeDesign->files()->findOrFail($fileId);
        $oldCategory = $media->getCustomProperty('category');
        $currentSort = (int) $media->getCustomProperty('sort_order');
    
        // Handle category change if provided
        if ($request->has('category') && $request->category != $oldCategory) {
            $newCategory = $request->category;
            $maxSort = $this->getMaxSortOrder($homeDesign, $newCategory);
            $newSort = min(max(1, (int) $request->sort_order), $maxSort + 1);
            
            // Remove from old category and reorder it
            $this->removeFileAndReorderCategory($homeDesign, $oldCategory, $media->id);
            
            // Update category and insert into new category
            $media->setCustomProperty('category', $newCategory);
            $this->insertFileIntoCategory($homeDesign, $newCategory, $media->id, $newSort);
        } else {
            // Same category - validate sort order doesn't exceed max
            $maxSort = $this->getMaxSortOrder($homeDesign, $oldCategory);
            $newSort = min(max(1, (int) $request->sort_order), $maxSort);
            
            // Only reorder if sort order actually changed
            if ($newSort != $currentSort) {
                $this->reorderCategoryWithFile($homeDesign, $oldCategory, $media->id, $newSort);
            }
        }
    
        $media->save();
    
        return apiResponse(200, "File Order sorted successfully", $media);
    }

    private function formatMedia($media)
    {
        $request = request();

        $translate = true;
        $lang = $request->get('lang', 'en');

        return [
            'id' => $media->id,
            'title' => $translate
            ? DynamicTranslator::auto_translate(
                $media->getCustomProperty('title'),
                $lang
            )
            : $media->getCustomProperty('title'),
            'category' => $translate
            ? DynamicTranslator::auto_translate(
                $media->category_name,
                $lang
            )
            : $media->category_name,
            'category_id' => $media->getCustomProperty('category'),
            'sort_order' => $media->getCustomProperty('sort_order'),
            'is_online' => $media->getCustomProperty('is_online'),
            'file_name' => $media->file_name,
            'file_url' => $media->getUrl(),
            'created_at' => $media->created_at,
            'updated_at' => $media->updated_at,
        ];
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Models\Tenant\Community;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Tenant\GalleryCategory;
use Illuminate\Support\Facades\DB as FacadesDB;
class CommunityFileController extends Controller
{
    public function index(Community $community,Request $request)
    {
       /* $community_files = $community->files()->get()->map(function ($media) {
                $category = GalleryCategory::find($media->getCustomProperty('category'));
                return [
                    'id' => $media->id,
                    'title' => $media->getCustomProperty('title'),
                    'category_name' => $category?->name ?? '',
                    'category' => $media->getCustomProperty('category'),
                    'sort_order' => $media->getCustomProperty('sort_order'),
                    'is_online' => $media->getCustomProperty('is_online'),
                    'file_name' => $media->file_name,
                    'file_url' => $media->getUrl(),
                ];
            });*/


                 $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        // Join with gallery_categories to get category name
        $filesQuery = $community->files()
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

            return apiResponse(200, "Community Files retrived successfully", [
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

        return apiResponse(200, "Community Files retrived successfully", [
            'data' => $files,
            'meta' => [
                'current_page' => $filesPaginated->currentPage(),
                'last_page' => $filesPaginated->lastPage(),
                'per_page' => $filesPaginated->perPage(),
                'total' => $filesPaginated->total(),
            ],
            'links' => $links
        ]);   
            

        //return apiResponse(200, "Community Files retrived successfully", $community_files);
    }

    // Store new file
    public function store(Request $request, Community $community)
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
            $existingFiles = $community->files()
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
            $media = $community
                ->addMedia($file)
                ->toMediaCollection('community_files');

            $media->setCustomProperty('title', $request->title);
            $media->setCustomProperty('category', $request->category);
            $media->setCustomProperty('sort_order', $sortOrder);
            $media->setCustomProperty('is_online', $request->is_online ?? true);
            $media->save();

            $uploadedMedia[] = $media;
          //  Log::info($media);
        }
        
    
        return apiResponse(201, "Community Files stored successfully", $media);
    }

    // Show one file
    public function show(Community $community, $fileId)
    {
        $media = $community->files()->findOrFail($fileId);
        return apiResponse(200, "Community File retrived successfully", $media);
    }

    // Update file metadata or replace file
    public function update(Request $request, Community $community, $fileId)
    {
        $media = $community->files()->findOrFail($fileId);

        $request->validate([
            'title' => 'sometimes|string',
            'category' => 'sometimes|string',
            'sort_order' => 'nullable|integer|min:1',
            'is_online' => 'boolean',
           // 'files' => 'nullable|file|max:10240',
            'files' => 'nullable|array',
            'files.*' => 'file|max:10240',
        ]);

        // If file replaced
      /*  if ($request->hasFile('file')) {
            $media->delete();
            $media = $community->addMediaFromRequest('file')->toMediaCollection('community_files');
        }

        */

         if ($request->hasFile('files') && count($request->file('files')) > 0) {
            $file = $request->file('files')[0];
            $media->delete();
            $media = $community->addMedia($file)->toMediaCollection('community_files');
        }

   

        // Update metadata
        if ($request->has('title')) $media->setCustomProperty('title', $request->title);
        if ($request->has('category')) $media->setCustomProperty('category', $request->category);
        if ($request->has('is_online')) $media->setCustomProperty('is_online', $request->is_online);

        // Handle sort order update with proper normalization
        if ($request->filled('sort_order')) {
            $currentCategory = $media->getCustomProperty('category');
            $newSort = max(1, (int) $request->sort_order); 

            $siblings = $community->files()
                ->where('custom_properties->category', $currentCategory)
                ->where('id', '!=', $media->id)
                ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
                ->get();

            $totalSiblings = $siblings->count();
            if ($newSort > $totalSiblings + 1) {
                $newSort = $totalSiblings + 1;
            }

            $currentSort = 1;
            foreach ($siblings as $sibling) {
                if ($currentSort == $newSort) {
                    $currentSort++;
                }
                $sibling->setCustomProperty('sort_order', $currentSort);
                $sibling->save();
                $currentSort++;
            }

            $media->setCustomProperty('sort_order', $newSort);
        }

        $media->save();

        return apiResponse(200, "Community File updated successfully", $media);
    }

    // Delete file
    public function destroy(Community $community, $fileId)
    {
        $media = $community->files()->findOrFail($fileId);
        $category = $media->getCustomProperty('category');
        $sortOrder = $media->getCustomProperty('sort_order');
        $media->delete();

        // Rearrange sort order for remaining
        $siblings = $community->files()
            ->where('custom_properties->category', $category)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
            ->get();

        $current = 1;
        foreach ($siblings as $sibling) {
            $sibling->setCustomProperty('sort_order', $current);
            $sibling->save();
            $current++;
        }

        return apiResponse(204, "Community File deleted successfully", $media);
    }

    public function toggleOnline(Request $request, Community $community, $fileId)
    {
        $request->validate([
            'is_online' => 'required|boolean',
        ]);

        $media = $community->files()->findOrFail($fileId);
        $media->setCustomProperty('is_online', $request->is_online);
        $media->save();
        return apiResponse(200, "Status changed successfully", $media);
    }

    public function updateSortOrder(Request $request, Community $community, $fileId)
    {
        $request->validate([
            'sort_order' => 'required|integer|min:1',
        ]);

        $media = $community->files()->findOrFail($fileId);
        $category = $media->getCustomProperty('category');
        $newSort = max(1, (int) $request->sort_order);

        $siblings = $community->files()
            ->where('custom_properties->category', $category)
            ->where('id', '!=', $media->id)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
            ->get();

        $totalSiblings = $siblings->count();
        if ($newSort > $totalSiblings + 1) {
            $newSort = $totalSiblings + 1;
        }

        $current = 1;
        foreach ($siblings as $sibling) {
            if ($current == $newSort) {
                $current++;
            }
            $sibling->setCustomProperty('sort_order', $current);
            $sibling->save();
            $current++;
        }

        $media->setCustomProperty('sort_order', $newSort);
        $media->save();

        return apiResponse(200, "File Order sorted successfully", $media);
    }
}

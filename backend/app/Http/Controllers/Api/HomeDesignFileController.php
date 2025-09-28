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
            'files.*' => 'required|file|max:10240', // validate each file
            'is_online' => 'boolean',
        ]);

        $uploadedMedia = [];

        foreach ($request->file('files') as $file) {
            // Determine sort order for this category
            $maxSort = $homeDesign->files()
                ->where('custom_properties->category', $request->category)
                ->max('custom_properties->sort_order');

            $sortOrder = $maxSort ? $maxSort + 1 : 1;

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
            'file' => 'nullable|file|max:10240',
        ]);

        if ($request->hasFile('file')) {
            $media->delete();
            $media = $homeDesign->addMediaFromRequest('file')->toMediaCollection('home_design_files');
        }

        if ($request->has('title'))
            $media->setCustomProperty('title', $request->title);
        if ($request->has('category'))
            $media->setCustomProperty('category', $request->category);
        if ($request->has('is_online'))
            $media->setCustomProperty('is_online', $request->is_online);

        if ($request->filled('sort_order')) {
            $category = $media->getCustomProperty('category');
            $newSort = $request->sort_order;

            $siblings = $homeDesign->files()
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

    public function destroy(HomeDesign $homeDesign, $fileId)
    {
        $media = $homeDesign->files()->findOrFail($fileId);
        $category = $media->getCustomProperty('category');
        $media->delete();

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
        $newSort = $request->sort_order;

        $siblings = $homeDesign->files()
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

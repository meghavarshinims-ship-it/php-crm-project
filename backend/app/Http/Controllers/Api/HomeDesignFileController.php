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
            $sortOrder = $this->getNextSortOrder($homeDesign, $request->category);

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

        $request->validate([
            'title' => 'sometimes|string',
            'category' => 'sometimes|string',
            'sort_order' => 'nullable|integer|min:1',
            'is_online' => 'boolean',
            'files' => 'nullable|array',
            'files.*' => 'file|max:10240',
        ]);

        $oldCategory = $media->getCustomProperty('category');
        $newCategory = $request->has('category') ? $request->category : $oldCategory;

        $categoryChanged = $request->has('category') && $oldCategory != $newCategory;
        $sortOrderChanged = $request->filled('sort_order');

        // Assign sort order if not provided during category change
        if ($categoryChanged && !$sortOrderChanged) {
            $request->merge(['sort_order' => $this->getNextSortOrder($homeDesign, $newCategory)]);
            $sortOrderChanged = true;
        }

        $newSort = $request->filled('sort_order')
            ? max(1, (int) $request->sort_order)
            : (int) $media->getCustomProperty('sort_order');

        // Handle file replacement
        if ($request->hasFile('files') && count($request->file('files')) > 0) {
            $file = $request->file('files')[0];
            $media->delete();

            $media = $homeDesign->addMedia($file)->toMediaCollection('home_design_files');
        }

        // Set custom properties
        if ($request->has('title')) $media->setCustomProperty('title', $request->title);
        if ($request->has('category')) $media->setCustomProperty('category', $request->category);
        if ($request->has('is_online')) $media->setCustomProperty('is_online', $request->is_online);

        // Reorder if needed
        if ($categoryChanged || $sortOrderChanged) {
            $this->reorderCategoryFiles($homeDesign, $newCategory, $media->id, $newSort);
            $media->setCustomProperty('sort_order', $newSort);
        }

        $media->save();

        return apiResponse(200, "Home Design File updated successfully", $this->formatMedia($media));
    }

    public function destroy(HomeDesign $homeDesign, $fileId)
    {
        $media = $homeDesign->files()->findOrFail($fileId);
        $category = $media->getCustomProperty('category');
        $media->delete();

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

        return apiResponse(200, "Status changed successfully", $this->formatMedia($media));
    }

    public function updateSortOrder(Request $request, HomeDesign $homeDesign, $fileId)
    {
        $request->validate([
            'sort_order' => 'required|integer|min:1',
        ]);

        $media = $homeDesign->files()->findOrFail($fileId);
        $category = $media->getCustomProperty('category');
        $newSort = max(1, (int) $request->sort_order);

        $this->reorderCategoryFiles($homeDesign, $category, $media->id, $newSort);

        $media = $homeDesign->files()->find($fileId);

        return apiResponse(200, "File Order sorted successfully", $this->formatMedia($media));
    }

    private function reorderCategoryFiles(HomeDesign $homeDesign, $category, $includeFileId = null, $includeFileSort = null)
    {
        $files = $homeDesign->files()
            ->where('custom_properties->category', $category)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
            ->get();

        if ($includeFileId && $includeFileSort !== null) {
            $files = $files->filter(fn($file) => $file->id != $includeFileId);
        }

        $includeFileSort = max(1, min($includeFileSort ?? 1, $files->count() + 1));

        $currentSort = 1;
        foreach ($files as $file) {
            if ($includeFileSort !== null && $currentSort == $includeFileSort) {
                $currentSort++;
            }

            $file->setCustomProperty('sort_order', $currentSort);
            $file->save();
            $currentSort++;
        }

        if ($includeFileId && $includeFileSort !== null) {
            $includedFile = $homeDesign->files()->find($includeFileId);
            if ($includedFile) {
                $includedFile->setCustomProperty('sort_order', $includeFileSort);
                $includedFile->save();
            }
        }
    }

    private function getNextSortOrder(HomeDesign $homeDesign, $category)
    {
        $maxSort = $homeDesign->files()
            ->where('custom_properties->category', $category)
            ->max('custom_properties->sort_order');

        return $maxSort ? ((int) $maxSort) + 1 : 1;
    }

    private function formatMedia($media)
    {
        return [
            'id' => $media->id,
            'title' => $media->getCustomProperty('title'),
            'category' => $media->getCustomProperty('category'),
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

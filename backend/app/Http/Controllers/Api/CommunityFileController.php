<?php

namespace App\Http\Controllers\Api;

use App\Models\Tenant\Community;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Tenant\GalleryCategory;
class CommunityFileController extends Controller
{
    public function index(Community $community)
    {
        $community_files = $community->files()->get()->map(function ($media) {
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
            });

        return apiResponse(200, "Community Files retrived successfully", $community_files);
    }

    // Store new file
    public function store(Request $request, Community $community)
    {
        $request->validate([
            'title' => 'required|string',
            'category' => 'required|string',
            'file' => 'required|file|max:10240',
            'is_online' => 'boolean',
        ]);
    
        // Get max sort_order within the same category
        $maxSort = $community->files()
            ->where('custom_properties->category', $request->category)
            ->max('custom_properties->sort_order');
    
        $sortOrder = $maxSort ? $maxSort + 1 : 1;
    
        $media = $community
            ->addMediaFromRequest('file')
            ->toMediaCollection('community_files');
    
        $media->setCustomProperty('title', $request->title);
        $media->setCustomProperty('category', $request->category);
        $media->setCustomProperty('sort_order', $sortOrder);
        $media->setCustomProperty('is_online', $request->is_online ?? true);
        $media->save();
    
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
            'file' => 'nullable|file|max:10240',
        ]);

        // If file replaced
        if ($request->hasFile('file')) {
            $media->delete();
            $media = $community->addMediaFromRequest('file')->toMediaCollection('community_files');
        }

        // Update metadata
        if ($request->has('title')) $media->setCustomProperty('title', $request->title);
        if ($request->has('category')) $media->setCustomProperty('category', $request->category);
        if ($request->has('is_online')) $media->setCustomProperty('is_online', $request->is_online);

        // Handle sort order update
        if ($request->filled('sort_order')) {
            $category = $media->getCustomProperty('category');
            $newSort = $request->sort_order;

            $siblings = $community->files()
                ->where('custom_properties->category', $category)
                ->where('id', '!=', $media->id)
                ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
                ->get();

            // Normalize others
            $current = 1;
            foreach ($siblings as $sibling) {
                if ($current == $newSort) $current++;
                $sibling->setCustomProperty('sort_order', $current);
                $sibling->save();
                $current++;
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
        $newSort = $request->sort_order;

        $siblings = $community->files()
            ->where('custom_properties->category', $category)
            ->where('id', '!=', $media->id)
            ->orderByRaw("CAST(json_unquote(json_extract(custom_properties, '$.sort_order')) AS UNSIGNED)")
            ->get();

        // Re-index siblings
        $current = 1;
        foreach ($siblings as $sibling) {
            if ($current == $newSort) $current++;
            $sibling->setCustomProperty('sort_order', $current);
            $sibling->save();
            $current++;
        }

        $media->setCustomProperty('sort_order', $newSort);
        $media->save();

        return apiResponse(200, "File Order sorted successfully", $media);
    }
}

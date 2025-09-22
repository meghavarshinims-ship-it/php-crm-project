<?php

namespace App\Http\Controllers\Api;

use App\Models\Tenant\HomeDesign;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class HomeDesignFileController extends Controller
{
    public function index(HomeDesign $homeDesign)
    {
        $files = $homeDesign->files()->get()->map(function ($media) {
            return [
                'id' => $media->id,
                'title' => $media->getCustomProperty('title'),
                'category' => $media->getCustomProperty('category'),
                'sort_order' => $media->getCustomProperty('sort_order'),
                'is_online' => $media->getCustomProperty('is_online'),
                'file_name' => $media->file_name,
                'file_url' => $media->getUrl(),
            ];
        });

        return apiResponse(200, "Home Design Files retrieved successfully", $files);
    }

    public function store(Request $request, HomeDesign $homeDesign)
    {
        $request->validate([
            'title' => 'required|string',
            'category' => 'required|string',
            'file' => 'required|file|max:10240',
            'is_online' => 'boolean',
        ]);

        $maxSort = $homeDesign->files()
            ->where('custom_properties->category', $request->category)
            ->max('custom_properties->sort_order');

        $sortOrder = $maxSort ? $maxSort + 1 : 1;

        $media = $homeDesign
            ->addMediaFromRequest('file')
            ->toMediaCollection('home_design_files');

        $media->setCustomProperty('title', $request->title);
        $media->setCustomProperty('category', $request->category);
        $media->setCustomProperty('sort_order', $sortOrder);
        $media->setCustomProperty('is_online', $request->is_online ?? true);
        $media->save();

        return apiResponse(201, "Home Design File stored successfully", $media);
    }

    public function show(HomeDesign $homeDesign, $fileId)
    {
        $media = $homeDesign->files()->findOrFail($fileId);
        return apiResponse(200, "Home Design File retrieved successfully", $media);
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

        return apiResponse(200, "Home Design File updated successfully", $media);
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

        return apiResponse(204, "Home Design File deleted successfully", $media);
    }

    public function toggleOnline(Request $request, HomeDesign $homeDesign, $fileId)
    {
        $request->validate([
            'is_online' => 'required|boolean',
        ]);

        $media = $homeDesign->files()->findOrFail($fileId);
        $media->setCustomProperty('is_online', $request->is_online);
        $media->save();

        return apiResponse(200, "Status changed successfully", $media);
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

        return apiResponse(200, "File Order sorted successfully", $media);
    }
}

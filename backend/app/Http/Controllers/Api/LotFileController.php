<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LotFileUploadRequest;
use App\Models\Tenant\Lot;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LotFileController extends Controller
{
    /**
     * Get files by type for a lot
     */
    public function index(Lot $lot, Request $request)
    {
        $validCollections = ['design_documents', 'lot_images'];

        $collection = $request->query('collection_name');

        if ($collection && in_array($collection, $validCollections)) {
            $collectionsToFetch = [$collection];
        } else {
            $collectionsToFetch = $validCollections;
        }

        $files = $lot->media()
            ->whereIn('collection_name', $collectionsToFetch)
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($media) {
                return [
                    'id' => $media->id,
                    'name' => $media->name,
                    'file_name' => $media->file_name,
                    'mime_type' => $media->mime_type,
                    'size' => $media->size,
                    'url' => $media->getUrl(),
                    'collection_name' => $media->collection_name,
                    'created_at' => $media->created_at->format('Y-m-d H:i:s'),
                ];
            });

        return apiResponse(200, "Files retrieved successfully", $files);
    }

    /**
     * Upload multiple files
     */
    public function store(LotFileUploadRequest $request, Lot $lot)
    {
        return DB::transaction(function () use ($request, $lot) {
            $uploadedFiles = [];

            foreach ($request->file('files') as $file) {
                $media = $lot->addMedia($file)
                    ->toMediaCollection($request->collection_name);
                
                $uploadedFiles[] = [
                    'id' => $media->id,
                    'name' => $media->name,
                    'file_name' => $media->file_name,
                    'mime_type' => $media->mime_type,
                    'size' => $media->size,
                    'url' => $media->getUrl(),
                    'collection_name' => $media->collection_name,
                    'created_at' => $media->created_at->format('Y-m-d H:i:s'),
                ];
            }

            return apiResponse(201, "Files uploaded successfully", $uploadedFiles);
        });
    }

    /**
     * Delete a file
     */
    public function destroy(Lot $lot, Request $request, $fileId)
    {
        $request->validate([
            'collection_name' => 'required|in:design_documents,lot_images'
        ]);

        $file = $lot->media()
            ->where('collection_name', $request->collection_name)
            ->where('id', $fileId)
            ->firstOrFail();

        $file->delete();

        return apiResponse(200, "File deleted successfully");
    }

    /**
     * Delete multiple files
     */
    public function destroyMultiple(Lot $lot, Request $request)
    {
        $request->validate([
            'file_ids' => 'required|array',
            'file_ids.*' => 'exists:media,id',
            'collection_name' => 'required|in:design_documents,lot_images'
        ]);

        $files = $lot->media()
            ->where('collection_name', $request->collection_name)
            ->whereIn('id', $request->file_ids)
            ->get();
        
        foreach ($files as $file) {
            $file->delete();
        }

        return apiResponse(200, "Files deleted successfully");
    }

    /**
     * Download a file
     */
    public function download(Lot $lot, Request $request, $fileId)
    {
        $request->validate([
            'collection_name' => 'required|in:design_documents,lot_images'
        ]);

        $file = $lot->media()
            ->where('collection_name', $request->collection_name)
            ->where('id', $fileId)
            ->firstOrFail();

        return response()->download($file->getPath(), $file->file_name);
    }
}
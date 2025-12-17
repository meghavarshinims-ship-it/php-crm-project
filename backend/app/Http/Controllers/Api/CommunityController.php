<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CommunityFileRequest;
use App\Http\Requests\CommunityRequest;
use App\Http\Resources\CommunityResource;
use App\Models\Tenant\Community;
use Illuminate\Http\Request;
use App\Models\Tenant\Media;
use App\Models\Tenant\Lot;
class CommunityController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $request->merge(['translation' => true]);

        $communities = Community::applyFilters($request->all())
            ->paginateData($limit);

        $communities = CommunityResource::collection($communities);

        return apiResponse(200, "Community retrived successfully", $communities);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(CommunityRequest $request)
    {
        $community = Community::createFromRequest($request);

        $community = new CommunityResource($community);

        return apiResponse(200, "Community saved successfully", $community);
    }

    /**
     * Display the specified resource.
     */
    public function show(Community $community)
    {
        $community = new CommunityResource($community);

        return apiResponse(200, "Community retrived successfully", $community);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(CommunityRequest $request, Community $community)
    {


        $community = $community->updateFromRequest($request);

        $community = new CommunityResource($community);

        return apiResponse(200, "Community updated successfully", $community);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Community $community)
    {

         Lot::where('community_id', $community->id)->delete();
        $community->delete();

        return apiResponse(200, "Community deleted successfully");
    }

    public function updateCommunityFiles(CommunityFileRequest $request, Community $community)
    {
        $community->clearMediaCollection($request->collection_type);

        if ($request->type == "Update") {
            $community->addMediaFromRequest($request->collection_type)
                ->toMediaCollection($request->collection_type);
        }

        $community = new CommunityResource($community);

        return apiResponse(200, "File updated successfully", $community);
    }

    public function videoDelete(Request $request)
    {
        $request->validate([
            'fileId' => 'required|integer',
        ]);
    
        $media = Media::findOrFail($request->fileId);
        $media->delete();
    
        return apiResponse(200, "Video deleted successfully");
    }
}

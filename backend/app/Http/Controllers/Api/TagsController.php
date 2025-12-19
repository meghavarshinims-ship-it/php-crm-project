<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CommunityTypeRequest;
use App\Http\Requests\TagRequest;
use App\Http\Resources\CommunityTypeResource;
use App\Http\Resources\TagResource;
use App\Models\Tenant\CommunityType;
use App\Models\Tenant\Tag;
use Illuminate\Http\Request;

class TagsController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $lang = $request->get('lang', 'en');

        $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);
            
        $tags = Tag::applyFilters($request->all())
            ->paginateData($limit);

        $tags = TagResource::collection($tags);

        return apiResponse(200, "Tags retrived successfully", $tags);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(TagRequest $request)
    {
        $tag = Tag::createFromRequest($request);

        $tag = new TagResource($tag);

        return apiResponse(200, "Tag saved successfully", $tag);
    }

    /**
     * Display the specified resource.
     */
    public function show(Tag $tag)
    {
        $tag = new TagResource($tag);

        return apiResponse(200, "Tag retrived successfully", $tag);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(TagRequest $request, Tag $tag)
    {
        $tag->updateFromRequest($request);

        $tag = new TagResource($tag);

        return apiResponse(200, "Tag updated successfully", $tag);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Tag $tag)
    {
        $tag->delete();

        return apiResponse(200, "Tag deleted successfully");
    }
}

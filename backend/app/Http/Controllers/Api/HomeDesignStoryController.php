<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\HomeDesignStoryRequest;
use App\Http\Resources\HomeDesignStoryResource;
use App\Models\Tenant\HomeDesignStory;
use Illuminate\Http\Request;

class HomeDesignStoryController extends Controller
{
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $request->merge([
            'translation' => true,
            'lang' => $request->get('lang', 'en'),
        ]);
        $stories = HomeDesignStory::paginate($limit);
        $stories = HomeDesignStoryResource::collection($stories);

        return apiResponse(200, "Home Design Stories retrieved successfully", $stories);
    }

    public function store(HomeDesignStoryRequest $request)
    {
        $story = HomeDesignStory::createFromRequest($request);
        $story = new HomeDesignStoryResource($story);

        return apiResponse(200, "Home Design Story saved successfully", $story);
    }

    public function show(HomeDesignStory $homeDesignStory)
    {
        $story = new HomeDesignStoryResource($homeDesignStory);
        return apiResponse(200, "Home Design Story retrieved successfully", $story);
    }

    public function update(HomeDesignStoryRequest $request, HomeDesignStory $homeDesignStory)
    {
        $homeDesignStory->updateFromRequest($request);
        $story = new HomeDesignStoryResource($homeDesignStory);

        return apiResponse(200, "Home Design Story updated successfully", $story);
    }

    public function destroy(HomeDesignStory $homeDesignStory)
    {
        $homeDesignStory->delete();
        return apiResponse(200, "Home Design Story deleted successfully");
    }
    public function getHomeDesignStory(Request $request)
    {
        $propertytype = HomeDesignStory::select('id', 'title')->whereNull('deleted_at')->get();

        return apiResponse(200, "Home design story retrieved successfully", $propertytype);
    }
}

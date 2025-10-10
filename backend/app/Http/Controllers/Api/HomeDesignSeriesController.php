<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\HomeDesignSeriesRequest;
use App\Http\Resources\HomeDesignSeriesResource;
use App\Models\Tenant\HomeDesignSeries;
use Illuminate\Http\Request;

class HomeDesignSeriesController extends Controller
{
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
       if ($limit === 'all') {
            // Return all records
            $stories = HomeDesignSeries::all();
        } else {
            // Paginate normally
            $stories = HomeDesignSeries::paginate($limit);
        }
        $stories = HomeDesignSeriesResource::collection($stories);

        return apiResponse(200, "Home Design Stories retrieved successfully", $stories);
    }

    public function store(HomeDesignSeriesRequest $request)
    {
        $story = HomeDesignSeries::createFromRequest($request);
        $story = new HomeDesignSeriesResource($story);

        return apiResponse(200, "Home design series saved successfully", $story);
    }

    public function show(HomeDesignSeries $HomeDesignSeries)
    {
        $story = new HomeDesignSeriesResource($HomeDesignSeries);
        return apiResponse(200, "Home design series retrieved successfully", $story);
    }

    public function update(HomeDesignSeriesRequest $request, HomeDesignSeries $HomeDesignSeries)
    {
        $HomeDesignSeries->updateFromRequest($request);
        $story = new HomeDesignSeriesResource($HomeDesignSeries);

        return apiResponse(200, "Home design series updated successfully", $story);
    }

    public function destroy(HomeDesignSeries $HomeDesignSeries)
    {
        $HomeDesignSeries->delete();
        return apiResponse(200, "Home design series deleted successfully");
    }
    public function getHomeDesignSeries(Request $request)
    {
        $propertytype = HomeDesignSeries::select('id', 'title')->whereNull('deleted_at')->get();

        return apiResponse(200, "Home design series retrieved successfully", $propertytype);
    }
}

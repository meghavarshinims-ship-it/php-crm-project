<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\HomeDesignStatusRequest;
use App\Http\Resources\HomeDesignStatusResource;
use App\Models\Tenant\HomeDesignStatus;
use Illuminate\Http\Request;

class HomeDesignStatusController extends Controller
{
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $statuses = HomeDesignStatus::paginate($limit);
        $statuses = HomeDesignStatusResource::collection($statuses);

        return apiResponse(200, "Home Design Statuses retrieved successfully", $statuses);
    }

    public function store(HomeDesignStatusRequest $request)
    {
        $status = HomeDesignStatus::createFromRequest($request);
        $status = new HomeDesignStatusResource($status);

        return apiResponse(200, "Home Design Status saved successfully", $status);
    }

    public function show(HomeDesignStatus $homeDesignStatus)
    {
        $status = new HomeDesignStatusResource($homeDesignStatus);
        return apiResponse(200, "Home Design Status retrieved successfully", $status);
    }

    public function update(HomeDesignStatusRequest $request, HomeDesignStatus $homeDesignStatus)
    {
        $homeDesignStatus->updateFromRequest($request);
        $status = new HomeDesignStatusResource($homeDesignStatus);

        return apiResponse(200, "Home Design Status updated successfully", $status);
    }

    public function destroy(HomeDesignStatus $homeDesignStatus)
    {
        $homeDesignStatus->delete();
        return apiResponse(200, "Home Design Status deleted successfully");
    }

    public function getHomeDesignStatus()
    {
        $statuses = HomeDesignStatus::select('id', 'name')->whereNull('deleted_at')->get();

        return apiResponse(200, "Home Design Status retrieved successfully", $statuses);
    }
}

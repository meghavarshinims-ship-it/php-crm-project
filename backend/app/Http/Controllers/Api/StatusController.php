<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StatusRequest;
use App\Http\Resources\StatusResource;
use App\Models\Tenant\Status;
use Illuminate\Http\Request;

class StatusController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $statuses = Status::paginate($limit);

        $statuses = StatusResource::collection($statuses);

        return apiResponse(200, "Statuses retrived successfully", $statuses);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StatusRequest $request)
    {
        $status = Status::createFromRequest($request);

        $status = new StatusResource($status);

        return apiResponse(200, "Status saved successfully", $status);
    }

    /**
     * Display the specified resource.
     */
    public function show(Status $status)
    {
        $status = new StatusResource($status);

        return apiResponse(200, "Status retrived successfully", $status);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(StatusRequest $request, Status $status)
    {
        $status->updateFromRequest($request);

        $status = new StatusResource($status);

        return apiResponse(200, "Status updated successfully", $status);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Status $status)
    {
        $status->delete();

        return apiResponse(200, "Status deleted successfully");
    }
    public function getStatus(Request $request)
    {
        $propertytype = Status::select('id', 'status')->whereNull('deleted_at')->get();

        return apiResponse(200, "Status retrieved successfully", $propertytype);
    }
}

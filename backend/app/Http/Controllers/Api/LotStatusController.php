<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LotStatusRequest;
use App\Http\Resources\LotStatusResource;
use App\Models\Tenant\LotStatus;
use Illuminate\Http\Request;

class LotStatusController extends Controller
{
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $request->merge([
            'translation' => true,
            'lang' => $request->get('lang', 'en'),
        ]);
        $lotStatuses = LotStatus::active()
            ->ordered()
            ->paginateData($limit);

        $lotStatuses = LotStatusResource::collection($lotStatuses);

        return apiResponse(200, "Lot statuses retrieved successfully", $lotStatuses);
    }

    public function store(LotStatusRequest $request)
    {
        $lotStatus = LotStatus::create($request->validated());

        $lotStatus = new LotStatusResource($lotStatus);

        return apiResponse(200, "Lot status saved successfully", $lotStatus);
    }

    public function show(LotStatus $lotStatus)
    {
        $lotStatus = new LotStatusResource($lotStatus);

        return apiResponse(200, "Lot status retrieved successfully", $lotStatus);
    }

    public function update(LotStatusRequest $request, LotStatus $lotStatus)
    {
        $lotStatus->update($request->validated());

        $lotStatus = new LotStatusResource($lotStatus);

        return apiResponse(200, "Lot status updated successfully", $lotStatus);
    }

    public function destroy(LotStatus $lotStatus)
    {
        // Check if status is being used by any lots
        if ($lotStatus->lots()->exists()) {
            return apiResponse(400, "Cannot delete lot status. It is being used by one or more lots.");
        }

        $lotStatus->delete();

        return apiResponse(200, "Lot status deleted successfully");
    }

    public function getAllActive()
    {
        $lotStatuses = LotStatus::active()
            ->ordered()
            ->get();

        $lotStatuses = LotStatusResource::collection($lotStatuses);

        return apiResponse(200, "Active lot statuses retrieved successfully", $lotStatuses);
    }
}
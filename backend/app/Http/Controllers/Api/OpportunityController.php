<?php

namespace App\Http\Controllers\Api;

use App\Constants\Role;
use App\Http\Controllers\Controller;
use App\Http\Requests\OpportunityRequest;
use App\Http\Requests\ReorderOpportunititesRequest;
use App\Http\Resources\OpportunityResource;
use App\Models\Tenant\Opportunity;
use Illuminate\Http\Request;

class OpportunityController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $roleService = app(\App\Services\RoleService::class);
        $role = $roleService->getRoleBySlug(Role::EMPLOYEEE_SUPER_ADMIN);
        
        // dd($role);

        $opportunities = Opportunity::applyFilters($request->all())
            // ->when($user->role_id !== $role->id, function ($query) use ($user) {
            //     $query->where(function ($q) use ($user) {
            //         $q->where("owner_id", $user->id) // owner
            //             ->orWhereHas("followers", function ($followerQuery) use ($user) {
            //                 $followerQuery->where("employees.id", $user->id); // follower
            //             });
            //     });
            // })
            ->paginateData($limit);

        $opportunities = OpportunityResource::collection($opportunities);

        return apiResponse(200, "Opportunities retrived successfully", $opportunities);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(OpportunityRequest $request)
    {
        $opportunity = Opportunity::createFromRequest($request);

        $opportunity = new OpportunityResource($opportunity);

        return apiResponse(200, "Opportunity saved successfully", $opportunity);
    }

    /**
     * Display the specified resource.
     */
    public function show(Opportunity $opportunity)
    {
        $opportunity = new OpportunityResource($opportunity);

        return apiResponse(200, "Opportunity retrived successfully", $opportunity);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(OpportunityRequest $request, Opportunity $opportunity)
    {
        $opportunity->updateFromRequest($request);

        $opportunity = new OpportunityResource($opportunity);

        return apiResponse(200, "Opportunity updated successfully", $opportunity);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Opportunity $opportunity)
    {
        $opportunity->delete();

        return apiResponse(200, "Opportunity deleted successfully");
    }

    public function reorderOpportunities(ReorderOpportunititesRequest $request)
    {
        foreach ($request->order as $item) {
            Opportunity::where('id', $item['id'])
                ->where('opportunity_stage_id', $request->opportunity_stage_id) // ensure safety
                ->update(['order' => $item['order']]);
        }

        return apiResponse(200, "Opportunity order updated successfully");
    }
}

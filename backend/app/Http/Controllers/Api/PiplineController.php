<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PiplineRequest;
use App\Http\Resources\PiplineResource;
use App\Models\Tenant\Pipline;
use App\Models\Tenant\Opportunity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\Pipeline;
use App\Models\Tenant\PipelineShare;
use App\Models\Tenant\OpportunityFollowers;
use Illuminate\Support\Facades\Log;
class PiplineController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        //\Log::info('Invalid credentials',[auth()->user()->role->slug]);
        $role = auth()->user()->role->slug;
        $loggedin_id = Auth::id();
       
        $piplines = Pipline::with(['shares' => function ($q) use ($loggedin_id) {
            $q->where('user_id', $loggedin_id)
            ->where('record_status', 1)
            ->select('id', 'pipeline_id', 'user_id', 'permission', 'added_by');
        }])->when($request->boolean('count'), function ($q) {
            $q->withCount('stages');
        })->applyFilters($request->all())
            ->when($role, function ($q) use($role, $loggedin_id) {
                if($role=='super_admin' || $role=='administrator'){
                }
                else{
                    return $q->where(function ($query) use ($loggedin_id) {
                        $query->where('piplines.created_by', $loggedin_id)
                              ->orWhereHas('shares', function ($shareQuery) use ($loggedin_id) {
                                  $shareQuery->where('user_id', $loggedin_id);
                              })
                              ->orWhereHas('opportunities', function ($oppQuery) use ($loggedin_id) {
                                  $oppQuery->where('owner_id', $loggedin_id)
                                           ->orWhereHas('followers', function ($followerQuery) use ($loggedin_id) {
                                               $followerQuery->where('employees.id', $loggedin_id);
                                           });
                              });
                    });
                }
            })
            ->paginateData($limit);
        //$piplines = Pipline::with(['shares'])->get();
        $piplines = PiplineResource::collection($piplines);
        return apiResponse(200, "Piplines retrived successfully", $piplines);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(PiplineRequest $request)
    {
        $pipline = Pipline::createFromRequest($request);
        $pipline->load('stages');
        $pipline = new PiplineResource($pipline);

        return apiResponse(200, "Pipline saved successfully", $pipline);
    }

    /**
     * Display the specified resource.
     */
    public function show(Pipline $pipline)
    {
        $pipline->load('stages');
        $pipline = new PiplineResource($pipline);

        return apiResponse(200, "Pipline retrived successfully", $pipline);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(PiplineRequest $request, Pipline $pipline)
    {
        $pipline->updateFromRequest($request);
        $pipline->load('stages');
        $pipline = new PiplineResource($pipline);

        return apiResponse(200, "Pipline updated successfully", $pipline);
    }
    public function share(Request $request)
    {
        $id=$request->id;
        $loggedin_id = Auth::id();
        $pipeline = Pipeline::on('tenant')->findOrFail($id);
        $validated = $request->validate([
           // 'user_ids' => 'required|array',
            'user_ids.*' => 'exists:tenant.employees,id',
            'permission' => 'nullable|in:view,edit,owner'
          //  'permission' => 'required|in:view,edit,owner',
        ]);
       $employee_list = [0];
       if(!empty($validated['user_ids'])){
        foreach ($validated['user_ids'] as $employeeId) {
                $employee_list[]=$employeeId;
        }
       }
       PipelineShare::on('tenant')->where('pipeline_id',$pipeline->id)->whereNotIn('user_id',$employee_list)->update(
                   ['record_status' => 0
                ]
        );
        if(!empty($validated['user_ids'])){
            foreach ($validated['user_ids'] as $employeeId) {
                PipelineShare::on('tenant')->updateOrCreate(
                    [
                        'pipeline_id' => $pipeline->id,
                        'user_id' => $employeeId
                    ],
                    ['permission' => $request->permission ?? 'view',
                    'record_status'=>1,
                    'added_by'=>$loggedin_id
                    // 'created_at' => now()
                    ]
                );
                
                $get_opportunities = Opportunity::where('pipline_id',$pipeline->id)->where('record_status',1)->get();
                $opportunity_l = [];
                foreach($get_opportunities as $k=>$v){
                    $opportunity_id = $v->id;
                    $follower_id  = $employeeId;
                    try{
                        OpportunityFollowers::on('tenant')->updateOrCreate(
                            [
                                'opportunity_id' => $opportunity_id,
                                'follower_id' => $follower_id
                            ],[
                                'created_at' => now()
                            ]
                        );
                    }catch(\Exception $e){
                        dd($e->getMessage());
                    }
                    
                }
            }
        }
        Pipeline::on('tenant')->where('id',$id)->update(['is_shared' => true]);
        return apiResponse(200, "Pipline shared successfully");
    }

    /**
     * Remove a shared user
     */
    public function revoke($pipelineId, $userId)
    {
        $pipeline = Pipeline::findOrFail($pipelineId);
        $pipeline->users()->detach($userId);

        return back()->with('success', 'User access revoked successfully.');
    }
    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Pipline $pipline)
    {
        Opportunity::where('pipline_id', $pipline->id)->delete();
        $pipline->delete();

        return apiResponse(200, "Pipline deleted successfully");
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Constants\Role;
use App\Http\Controllers\Controller;
use App\Http\Requests\OpportunityRequest;
use App\Http\Requests\ReorderOpportunititesRequest;
use App\Http\Resources\OpportunityResource;
use App\Models\Tenant\Opportunity;
use App\Models\Tenant\OpportunityStage;
use Illuminate\Http\Request;
use DB;
use App\Services\EmailSequenceService;

class OpportunityController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    protected EmailSequenceService $emailSequenceService;

    public function __construct(
        EmailSequenceService $emailSequenceService
    ) {
        $this->emailSequenceService = $emailSequenceService;
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $roleSlug = $user?->role?->slug;
        $stage_id = $request->stage_id;

        $opportunities = Opportunity::applyFilters($request->all())
            ->when($roleSlug == "general_user", function ($query) use ($user) {
                $query->where(function ($q) use ($user) {
                    // 1️⃣ Check if user is the owner
                    $q->where('owner_id', $user->id)
                        // 2️⃣ OR if user is one of the followers
                        ->orWhereHas('followers', function ($followerQuery) use ($user) {
                            $followerQuery->where('follower_id', $user->id);
                        });
                });
            })
            ->when(!empty($stage_id), function ($q) use ($stage_id) {
                $q->where('opportunity_stage_id', $stage_id);
            })
            ->paginateData($limit);

        $opportunities = OpportunityResource::collection($opportunities);

        return apiResponse(200, "Opportunities retrived successfully", $opportunities);
    }

    public function opportunity_data(Request $request)
    {
        $user = $request->user();
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $page = $request->has('page') ? $request->page : 1;
        $roleSlug = $user?->role?->slug;
        $stage_id = $request->has('stage_id') ? $request->stage_id : 0;
        $pipeline_id =  $request->has('pipeline_id') ? $request->pipeline_id : 4;
        $total = [];
        $count = [];
        $opportunity_list = [];
        $opportunity_stage_name = [];
        $view = $request->view;
        $stage_ids = [];
        if ($view == 'grid') {
            if ($stage_id == 0) {
                $opportunityStages = OpportunityStage::where('pipline_id', $pipeline_id)
                    ->orderBy('order')
                    ->get();
                foreach ($opportunityStages as $k => $v) {
                    $stage_ids[] = $v->id;
                    $opportunity_stage_name[$v->id] = $v->name;
                    $totalAmount = Opportunity::when($roleSlug == "general_user", function ($query) use ($user) {
                        $query->where(function ($q) use ($user) {
                            $q->where('owner_id', $user->id)
                                ->orWhereHas('followers', function ($followerQuery) use ($user) {
                                    $followerQuery->where('follower_id', $user->id);
                                });
                        });
                    })
                        ->where('opportunity_stage_id', $v->id)
                        ->selectRaw("COUNT(*) as total_count, SUM(opportunity_value) as total_amount")->first();
                    $total[$v->id] = $totalAmount->total_amount;
                    $count[$v->id] = $totalAmount->total_count;
                }

                $opportunities = Opportunity::with('source_details', 'owner', 'single_contact', 'selected_opportunityStatus')->fromSub(function ($sub) use ($request, $roleSlug, $user, $stage_ids) {
                    $filterQuery = Opportunity::query()
                        ->applyFilters($request->all())
                        ->select(
                            'opportunities.*',
                            DB::raw("
                                ROW_NUMBER() OVER (
                                    PARTITION BY opportunity_stage_id
                                    ORDER BY updated_at DESC
                                ) AS row_num
                            ")
                        );

                    // Role filter
                    if ($roleSlug === "general_user") {
                        $filterQuery->where(function ($q) use ($user) {
                            $q->where('owner_id', $user->id)
                                ->orWhereHas('followers', function ($fq) use ($user) {
                                    $fq->where('follower_id', $user->id);
                                });
                        });
                    }

                    // Stage filter
                    if (!empty($stage_ids)) {
                        $filterQuery->whereIn('opportunity_stage_id', $stage_ids);
                    }

                    $sub->from(DB::raw("({$filterQuery->toSql()}) as t"))
                        ->mergeBindings($filterQuery->getQuery());
                }, 'opportunities')
                    ->where('row_num', '<=', 10)
                    ->get();

                foreach ($opportunities as $k => $v) {

                    if (isset($opportunity_list[$opportunity_stage_name[$v->opportunity_stage_id]])) {
                        $opportunity_list[$opportunity_stage_name[$v->opportunity_stage_id]][] = array('opportunity_name' => $v->opportunity_name, 'source' => $v->source_details->name ?? '', 'opportunity_amount' => $v->opportunity_value, 'opportunity_id' => $v->id, 'contact_id' => $v->contact_id, 'owner_name' => trim($v->owner->first_name . ' ' . ($v->owner->last_name ?? '')), 'contact_name' => trim($v->single_contact->first_name . ' ' . ($v->owner->single_contact->last_name ?? '')), 'status' => $v->selected_opportunityStatus->status ?? '');
                    } else {
                        $opportunity_list[$opportunity_stage_name[$v->opportunity_stage_id]] = ['total' => $total[$v->opportunity_stage_id], "count" => $count[$v->opportunity_stage_id], array('opportunity_name' => $v->opportunity_name, 'source' => $v->source_details->name ?? '', 'opportunity_amount' => $v->opportunity_value, 'opportunity_id' => $v->id, 'contact_id' => $v->contact_id, 'owner_name' => trim($v->owner->first_name . ' ' . ($v->owner->last_name ?? '')), 'contact_name' => trim($v->single_contact->first_name . ' ' . ($v->owner->single_contact->last_name ?? '')), 'status' => $v->selected_opportunityStatus->status ?? '')];
                    }
                }
            } else {
                $stage_ids = [$stage_id];
                $opportunityStages = OpportunityStage::whereIn('id', $stage_ids)
                    ->orderBy('order')
                    ->get();
                foreach ($opportunityStages as $k => $v) {
                    $stage_ids[] = $v->id;
                    $opportunity_stage_name[$v->id] = $v->name;
                    $totalAmount = Opportunity::when($roleSlug == "general_user", function ($query) use ($user) {
                        $query->where(function ($q) use ($user) {
                            $q->where('owner_id', $user->id)
                                ->orWhereHas('followers', function ($followerQuery) use ($user) {
                                    $followerQuery->where('follower_id', $user->id);
                                });
                        });
                    })
                        ->where('opportunity_stage_id', $v->id)
                        ->selectRaw("COUNT(*) as total_count, SUM(opportunity_value) as total_amount")->first();
                    $total[$v->id] = $totalAmount->total_amount;
                    $count[$v->id] = $totalAmount->total_count;
                }


                $opportunities = Opportunity::with('source_details')->applyFilters($request->all())
                    ->when($roleSlug == "general_user", function ($query) use ($user) {
                        $query->where(function ($q) use ($user) {
                            // 1️⃣ Check if user is the owner
                            $q->where('owner_id', $user->id)
                                // 2️⃣ OR if user is one of the followers
                                ->orWhereHas('followers', function ($followerQuery) use ($user) {
                                    $followerQuery->where('follower_id', $user->id);
                                });
                        });
                    })
                    ->when(!empty($stage_ids), function ($q) use ($stage_ids) {
                        $q->whereIn('opportunity_stage_id', $stage_ids);
                    })
                    ->paginateData($limit);
                //dd($opportunities);
                foreach ($opportunities->items() as $k => $v) {

                    if (isset($opportunity_list[$opportunity_stage_name[$v->opportunity_stage_id]])) {
                        $opportunity_list[$opportunity_stage_name[$v->opportunity_stage_id]][] = array('opportunity_name' => $v->opportunity_name, 'source' => $v->source_details->name ?? '', 'opportunity_amount' => $v->opportunity_value, 'opportunity_id' => $v->id);
                    } else {
                        $opportunity_list[$opportunity_stage_name[$v->opportunity_stage_id]] = ['total' => $total[$v->opportunity_stage_id], "count" => $count[$v->opportunity_stage_id], array('opportunity_name' => $v->opportunity_name, 'source' => $v->source_details->name ?? '', 'opportunity_amount' => $v->opportunity_value, 'opportunity_id' => $v->id)];
                    }
                }
            }
        } else {
            $opportunity_list = Opportunity::applyFilters($request->all())
                ->when($roleSlug == "general_user", function ($query) use ($user) {
                    $query->where(function ($q) use ($user) {
                        // 1️⃣ Check if user is the owner
                        $q->where('owner_id', $user->id)
                            // 2️⃣ OR if user is one of the followers
                            ->orWhereHas('followers', function ($followerQuery) use ($user) {
                                $followerQuery->where('follower_id', $user->id);
                            });
                    });
                })
                ->when(!empty($stage_id), function ($q) use ($stage_id) {
                    $q->whereIn('opportunity_stage_id', [$stage_id]);
                })
                ->paginateData($limit);
        }
        return apiResponse(200, "Opportunities retrived successfully", $opportunity_list);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(OpportunityRequest $request)
    {
        $opportunity = Opportunity::createFromRequest($request);

        $opportunity = new OpportunityResource($opportunity);
        try {
            $this->emailSequenceService->triggerWelcomeEmails('Opportunity Created', 'Opportunity', $opportunity->id);
        } catch (\Exception $e) {
            // Log the exception or handle it as needed 
        }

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
        // Store old values BEFORE update
        $oldStatus = $opportunity->opportunity_status_id;
        $oldStage  = $opportunity->opportunity_stage_id;

        // Update the opportunity
        $opportunity->updateFromRequest($request);

        // Reload updated data
        $opportunityResource = new OpportunityResource($opportunity);

        // Trigger Normal Opportunity Updated
        try {
            $this->emailSequenceService->triggerWelcomeEmails(
                'Opportunity Updated',
                'Opportunity',
                $opportunity->id
            );

            // Trigger Status Change Email

            if ($oldStatus != $request->opportunity_status_id) {

                $this->emailSequenceService->triggerWelcomeEmails(
                    'Opportunity Status Changed',
                    'Opportunity',
                    $opportunity->id
                );
            }

            // Trigger Stage Change Email 
            if ($oldStage != $request->opportunity_stage_id) {

                $this->emailSequenceService->triggerWelcomeEmails(
                    'Opportunity Stage Changed',
                    'Opportunity',
                    $opportunity->id
                );
            }
        } catch (\Exception $e) {
            // Log the exception or handle it as needed 
        }

        return apiResponse(
            200,
            "Opportunity updated successfully",
            $opportunityResource
        );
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

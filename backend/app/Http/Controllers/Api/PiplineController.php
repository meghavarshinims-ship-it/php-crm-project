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
use App\Helpers\DynamicTranslator;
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
        $lang = $request->input('lang', 'en');

        if ($lang !== 'en' && !$request->has('translation')) {
            $request->merge(['translation' => true]);
        }

        // Build base query for counting
        $baseQuery = Pipline::query()
            ->applyFilters($request->all())
            ->when($role, function ($q) use ($role, $loggedin_id) {
                if ($role == 'super_admin' || $role == 'administrator') {
                } else {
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
            });

        // Execute data query
        $query = (clone $baseQuery)
            ->with([
                'shares' => function ($q) use ($loggedin_id) {
                    $q->where('user_id', $loggedin_id)
                        ->where('record_status', 1)
                        ->select('id', 'pipeline_id', 'user_id', 'permission', 'added_by');
                },
                'agent',
                'createdBy'
            ])
            ->when($request->boolean('count'), function ($q) {
                $q->withCount(['stages', 'opportunities']);
            })
            ->orderBy('id', 'desc');

        $piplines = $limit === 'all' ? $query->get() : $query->cursorPaginate($limit);

        // Calculate total count
        $totalPipelines = $baseQuery->count();

        $view = $request->get('view');
        $items = ($limit === 'all' ? $piplines : collect($piplines->items()))->map(function ($item) use ($view) {
            return new PiplineResource($item, $view);
        });

        $meta = [
            'per_page' => $limit === 'all' ? $totalPipelines : $piplines->perPage(),
            'next_cursor' => $limit === 'all' ? null : $piplines->nextCursor()?->encode(),
            'prev_cursor' => $limit === 'all' ? null : $piplines->previousCursor()?->encode(),
            'has_more' => $limit === 'all' ? false : $piplines->hasMorePages(),
            'total_pipelines' => (int) $totalPipelines,
            'total' => (int) $totalPipelines,
            'current_page' => null,
            'last_page' => null,
        ];

        return response()->json([
            'code' => 200,
            'message' => "Piplines retrived successfully",
            'data' => $items,
            'meta' => $meta,
            'links' => [
                'next' => $limit === 'all' ? null : $piplines->nextPageUrl(),
                'prev' => $limit === 'all' ? null : $piplines->previousPageUrl(),
            ],
        ], 200);
    }

    public function getEditOpportunity(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        //\Log::info('Invalid credentials',[auth()->user()->role->slug]);
        $role = auth()->user()->role->slug;
        $loggedin_id = Auth::id();

        $piplines = Pipline::with([
            'shares' => function ($q) use ($loggedin_id) {
                $q->where('user_id', $loggedin_id)
                    ->where('record_status', 1)
                    ->select('id', 'pipeline_id', 'user_id', 'permission', 'added_by');
            },
            'agent',
            'createdBy'
        ])->applyFilters($request->all())
            ->when($role, function ($q) use ($role, $loggedin_id) {
                if ($role == 'super_admin' || $role == 'administrator') {
                } else {
                    return $q->where('piplines.created_by', $loggedin_id)
                        ->orWhereHas('shares', function ($shareQuery) use ($loggedin_id) {
                            $shareQuery->where('user_id', $loggedin_id);
                        });
                }
            })
            ->paginateData($limit);
        //$piplines = Pipline::with(['shares'])->get();
        $piplines = PiplineResource::collection($piplines);
        return apiResponse(200, "Piplines retrived successfully", $piplines);
    }


    public function pipelinesList(Request $request)
    {
        try {
            $limit   = $request->get('limit', config('crm.limit'));
            $user    = auth()->user();
            $role    = $user->role->slug;
            $userId  = $user->id;

            $lang = $request->get('lang', 'en');
            $translate = $lang !== 'en';
            $searchName = $request->get('name');
            /**
             * Base query (ONLY required columns)
             */
            $query = Pipline::query()
                ->select([
                    'piplines.id',
                    'piplines.name',
                ]);
            /**
             * 🔍 Name filter (DIRECT & FAST)
             */
            if (!empty($searchName)) {
                $query->where('piplines.name', 'LIKE', "%{$searchName}%");
            }

            /**
             * Role-based access control (same logic, optimized)
             */
            if (!in_array($role, ['super_admin', 'administrator'])) {
                $query->where(function ($q) use ($userId) {
                    $q->where('piplines.created_by', $userId)
                        ->orWhereExists(function ($sub) use ($userId) {
                            $sub->selectRaw(1)
                                ->from('pipeline_shares')
                                ->whereColumn('pipeline_shares.pipeline_id', 'piplines.id')
                                ->where('pipeline_shares.user_id', $userId)
                                ->where('pipeline_shares.record_status', 1);
                        });
                });
            }

            /**
             * Attach shares ONLY for logged-in user
             */
            $query->with([
                'shares' => function ($q) use ($userId) {
                    $q->select('id', 'pipeline_id', 'user_id', 'permission', 'record_status')
                        ->where('user_id', $userId)
                        ->where('record_status', 1);
                },
                'agent',
                'createdBy'
            ]);

            /**
             * Fetch data
             */
            $pipelines = $limit === 'all'
                ? $query->orderByDesc('piplines.id')->get()
                : $query->orderByDesc('piplines.id')->paginate($limit);

            /**
             * Lightweight transform
             */
            $transform = function ($item) use ($translate, $lang) {
                return [
                    'id'   => $item->id,
                    'name' => $translate
                        ? DynamicTranslator::auto_translate($item->name, $lang)
                        : $item->name,
                    'agent' => $item->agent,
                    'createdBy' => $item->createdBy,

                    'shares' => $item->shares->map(function ($share) {
                        return [
                            'id'           => $share->id,
                            'user_id'      => $share->user_id,
                            'permission'   => $share->permission,
                            'record_status' => $share->record_status,
                        ];
                    })->values(),
                ];
            };

            if ($pipelines instanceof \Illuminate\Pagination\AbstractPaginator) {
                $pipelines->setCollection(
                    $pipelines->getCollection()->map($transform)
                );
            } else {
                $pipelines = $pipelines->map($transform);
            }

            return apiResponse(
                200,
                'Pipelines retrieved successfully',
                $pipelines
            );
        } catch (\Throwable $e) {

            \Log::error('Failed fetching pipeline list', [
                'error' => $e->getMessage(),
                'user_id' => auth()->id(),
            ]);

            return apiResponse(500, 'Failed to fetch pipelines');
        }
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(PiplineRequest $request)
    {
        $pipline = Pipline::createFromRequest($request);
        $pipline->load(['stages', 'agent', 'createdBy']);
        $piplineResource = new PiplineResource($pipline);

        return apiResponse(200, "Pipline saved successfully", $piplineResource);
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, Pipline $pipline)
    {
        $pipline->load([
            'agent',
            'createdBy',
            'stages' => function ($q) {
                $q->withCount('opportunities')->orderBy('order');
            }
        ]);
        $view = $request->get('view');
        $piplineResource = new PiplineResource($pipline, $view);

        return apiResponse(200, "Pipline retrived successfully", $piplineResource);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(PiplineRequest $request, Pipline $pipline)
    {
        $pipline->updateFromRequest($request);
        $pipline->load(['stages', 'agent', 'createdBy']);
        $piplineResource = new PiplineResource($pipline);

        return apiResponse(200, "Pipline updated successfully", $piplineResource);
    }
    public function share(Request $request)
    {
        $id = $request->id;
        $loggedin_id = Auth::id();
        $pipeline = Pipeline::on('tenant')->findOrFail($id);
        $validated = $request->validate([
            // 'user_ids' => 'required|array',
            'user_ids.*' => 'exists:tenant.employees,id',
            'permission' => 'nullable|in:view,edit,owner'
            //  'permission' => 'required|in:view,edit,owner',
        ]);
        $employee_list = [0];
        if (!empty($validated['user_ids'])) {
            foreach ($validated['user_ids'] as $employeeId) {
                $employee_list[] = $employeeId;
            }
        }
        PipelineShare::on('tenant')->where('pipeline_id', $pipeline->id)->whereNotIn('user_id', $employee_list)->update(
            [
                'record_status' => 0
            ]
        );
        if (!empty($validated['user_ids'])) {
            foreach ($validated['user_ids'] as $employeeId) {
                PipelineShare::on('tenant')->updateOrCreate(
                    [
                        'pipeline_id' => $pipeline->id,
                        'user_id' => $employeeId
                    ],
                    [
                        'permission' => $request->permission ?? 'view',
                        'record_status' => 1,
                        'added_by' => $loggedin_id
                        // 'created_at' => now()
                    ]
                );

                // $get_opportunities = Opportunity::where('pipline_id', $pipeline->id)->where('record_status', 1)->get();
                // $opportunity_l = [];
                // foreach ($get_opportunities as $k => $v) {
                //     $opportunity_id = $v->id;
                //     $follower_id  = $employeeId;
                //     try {
                //         OpportunityFollowers::on('tenant')->updateOrCreate(
                //             [
                //                 'opportunity_id' => $opportunity_id,
                //                 'follower_id' => $follower_id
                //             ],
                //             [
                //                 'created_at' => now()
                //             ]
                //         );
                //     } catch (\Exception $e) {
                //         dd($e->getMessage());
                //     }
                // }
            }
        }
        Pipeline::on('tenant')->where('id', $id)->update(['is_shared' => true]);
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

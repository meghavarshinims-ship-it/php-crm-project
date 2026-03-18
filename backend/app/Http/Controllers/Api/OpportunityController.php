<?php

namespace App\Http\Controllers\Api;

use App\Constants\Role;
use App\Http\Controllers\Controller;
use App\Http\Requests\OpportunityRequest;
use App\Http\Requests\ReorderOpportunititesRequest;
use App\Http\Requests\BulkTransferOpportunitiesRequest;
use App\Http\Resources\OpportunityResource;
use App\Models\Tenant\Opportunity;
use App\Models\Tenant\OpportunityFollowers;
use App\Models\Tenant\OpportunityStage;
use Illuminate\Http\Request;
use DB;
use App\Models\Tenant\Contact;
use App\Services\EmailSequenceService;
use App\Helpers\DynamicTranslator;
use App\Models\Tenant\LeadSource;
use App\Enums\PriorityEnum;
use App\Http\Requests\StoreOpportunityContactRequest;

use Illuminate\Validation\Rule;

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

    /**
     * Return distinct opportunity values (for filters/dropdowns).
     */
    public function values(Request $request)
    {
            $limit = $request->get('limit', config('crm.limit'));
             $values = Opportunity::query()
            ->whereNotNull('opportunity_value')
            ->select('opportunity_value')
            ->distinct()
            ->orderByDesc('opportunity_value')
            ->limit($limit)
            ->get()
            ->map(function ($item) {
            $value = $item->opportunity_value;
                return [
                'id' => (string) $value,
                'value' => (string) $value,
            ];
            });

        return apiResponse(200, "Opportunity values retrieved successfully", $values);
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $roleSlug = $user?->role?->slug;
        $stage_id = $request->stage_id;
        $owner_id = (array) $request->owner_id;
        $opportunity_source = $request->has('opportunity_source') ? (array) $request->opportunity_source : [];
        $opportunity_name = $request->has('opportunity_name') ? $request->opportunity_name : '';
        $contact_id = $request->has('contact_id') ? $request->contact_id : '';
        $opportunity_status_id = $request->has('opportunity_status_id') ? (array) $request->opportunity_status_id : [];
        if (in_array(1, $opportunity_status_id)) {
            $opportunity_status_id[] = null;
        }
        $opportunity_value = $request->has('opportunity_value') ? (array) $request->opportunity_value : [];
        $opportunity_value_range = $request->has('opportunity_value_range') ? (array) $request->opportunity_value_range : [];
        $applyValueRange = function ($q) use ($opportunity_value_range) {
            $q->where(function ($sub) use ($opportunity_value_range) {
                foreach ($opportunity_value_range as $range) {
                    if (str_contains($range, '-')) {
                        [$min, $max] = array_map('floatval', explode('-', $range));
                        $sub->orWhereBetween('opportunity_value', [$min, $max]);
                    } elseif (str_ends_with($range, '+')) {
                        $min = floatval(rtrim($range, '+'));
                        $sub->orWhere('opportunity_value', '>=', $min);
                    } else {
                        $val = floatval($range);
                        $sub->orWhere('opportunity_value', $val);
                    }
                }
            });
        };
        $applyValueRange = function ($q) use ($opportunity_value_range) {
            $q->where(function ($sub) use ($opportunity_value_range) {
                foreach ($opportunity_value_range as $range) {
                    if (str_contains($range, '-')) {
                        [$min, $max] = array_map('floatval', explode('-', $range));
                        $sub->orWhereBetween('opportunity_value', [$min, $max]);
                    } elseif (str_ends_with($range, '+')) {
                        $min = floatval(rtrim($range, '+'));
                        $sub->orWhere('opportunity_value', '>=', $min);
                    } else {
                        $val = floatval($range);
                        $sub->orWhere('opportunity_value', $val);
                    }
                }
            });
        };
        $followers_id = $request->has('followers_id') ? (array) $request->followers_id : [];
        $opportunity_list = [];
        if (!empty($followers_id)) {
            $followers_list = OpportunityFollowers::whereIn('follower_id', $followers_id)->select('opportunity_id')->get();
            foreach ($followers_list as $k => $v) {
                $opportunity_list[] = $v->opportunity_id;
            }
        }

        $userId = $user->id;

        // Build base query for counting
        $baseQuery = Opportunity::query()
            ->when(!in_array($roleSlug, ['super_admin', 'administrator']), function ($query) use ($userId) {
                $query->where(function ($q) use ($userId) {
                    $q->where('owner_id', $userId)
                        ->orWhereHas('followers', function ($followerQuery) use ($userId) {
                            $followerQuery->where('employees.id', $userId);
                        });
                });
            })
            ->when(!empty($owner_id), function ($q) use ($owner_id) {
                $q->whereIn('owner_id', $owner_id);
            })
            ->when(!empty($stage_id), function ($q) use ($stage_id) {
                $q->where('opportunity_stage_id', $stage_id);
            })
            ->when(!empty($opportunity_status_id), function ($q) use ($opportunity_status_id) {
                $q->whereIn('opportunity_status_id', $opportunity_status_id);
                if (in_array(null, $opportunity_status_id, true)) {
                    $q->orWhereNull('opportunity_status_id');
                }
            })
            ->when(!empty($opportunity_source), function ($q) use ($opportunity_source) {
                $q->whereIn('source_id', $opportunity_source);
            })
            ->when(!empty($opportunity_name), function ($q) use ($opportunity_name) {
                $q->where('opportunity_name', 'LIKE', '%' . $opportunity_name . '%');
            })
            ->when($request->has('pipline_id'), function ($q) use ($request) {
                $q->where('pipline_id', $request->pipline_id);
            })
            ->when(!empty($contact_id), function ($q) use ($contact_id) {
                $q->where('contact_id', $contact_id);
            })
            ->when(!empty($opportunity_value), function ($q) use ($opportunity_value) {
                $q->whereIn('opportunity_value', $opportunity_value);
            })
            ->when(!empty($opportunity_value_range), $applyValueRange)
            ->when(!empty($followers_id), function ($q) use ($opportunity_list) {
                $q->whereIn('id', $opportunity_list);
            });

        // Execute data query with cursor pagination
        $opportunities = (clone $baseQuery)
            ->select([
                'id',
                'opportunity_name',
                'email',
                'opportunity_value',
                'contact_id',
                'opportunity_stage_id',
                'opportunity_status_id',
                'owner_id',
                'business_name',
                'last_status_changed_at',
                'last_stage_changed_at',
                'created_at',
                'updated_at',
                'pipline_id',
                'phone_no',
            ])
            ->with([
                'contact:id,first_name,last_name',
                'opportunityStage:id,name',
                'opportunityStatus:id,status',
                'owner:id,first_name,last_name,profile_picture',
                'tags:id,name',
            ])
            ->orderBy('created_at', 'desc')
            ->paginate($limit);

        $items = collect($opportunities->items())->map(function ($item) {
            return new OpportunityResource($item, 'list');
        });

        return response()->json([
            'code' => 200,
            'message' => "Opportunities retrieved successfully",
            'data' => $items,
            'meta' => [
                'per_page' => $opportunities->perPage(),
                'next_cursor' => null,
                'prev_cursor' => null,
                'has_more' => $opportunities->hasMorePages(),
                'total_opportunities' => (int) $opportunities->total(),
                'total' => (int) $opportunities->total(),
                'current_page' => $opportunities->currentPage(),
                'last_page' => $opportunities->lastPage(),
            ],
            'links' => [
                'next' => $opportunities->nextPageUrl(),
                'prev' => $opportunities->previousPageUrl(),
            ],
        ], 200);
    }

    public function editOpportunity(Request $request, Opportunity $opportunity)
    {
        try {
            $lang = $request->get('lang', 'en');
            $translate = $lang !== 'en';

            $opportunity->load([
                'contact:id,first_name,last_name,email,phone_no',
                'additionalContacts:id',
                'pipline:id,name',
                'owner:id,first_name,profile_picture',
                'followers:id',
                'tags:id',
            ]);

            return apiResponse(
                200,
                'Opportunity retrieved successfully',
                [
                    'contact' => $opportunity->contact ? [
                        'id' => $opportunity->contact->id,
                        'first_name' => $translate
                            ? DynamicTranslator::auto_translate($opportunity->contact->first_name, $lang)
                            : $opportunity->contact->first_name,
                        'last_name' => $translate
                            ? DynamicTranslator::auto_translate($opportunity->contact->last_name, $lang)
                            : $opportunity->contact->last_name,
                        'email' => $opportunity->contact->email,
                        'phone_no' => $opportunity->contact->phone_no,
                    ] : null,

                    'additional_contacts' => $opportunity->additionalContacts
                        ->pluck('id')
                        ->map(fn($id) => ['id' => $id])
                        ->values(),

                    'opportunity_name' => $translate
                        ? DynamicTranslator::auto_translate($opportunity->opportunity_name, $lang)
                        : $opportunity->opportunity_name,

                    'pipeline' => $opportunity->pipline
                        ? ['id' => $opportunity->pipline->id]
                        : null,

                    'opportunity_stage_id' => $opportunity->opportunity_stage_id,
                    'opportunity_status_id' => $opportunity->opportunity_status_id,
                    'opportunity_value' => $opportunity->opportunity_value,

                    'owner' => $opportunity->owner ? [
                        'id' => $opportunity->owner->id,
                        'profile_picture' => $opportunity->owner->profile_picture,
                    ] : null,

                    'followers' => $opportunity->followers
                        ->pluck('id')
                        ->map(fn($id) => ['id' => $id])
                        ->values(),

                    'business_name' => $translate && $opportunity->business_name
                        ? DynamicTranslator::auto_translate($opportunity->business_name, $lang)
                        : $opportunity->business_name,

                    'opportunity_source' => $opportunity->source_id,

                    'tags' => $opportunity->tags
                        ->pluck('id')
                        ->map(fn($id) => ['id' => $id])
                        ->values(),
                ]
            );
        } catch (\Throwable $e) {
            \Log::error('Edit opportunity failed', [
                'error' => $e->getMessage(),
                'opportunity_id' => $opportunity->id ?? null,
            ]);

            return apiResponse(500, 'Failed to fetch opportunity');
        }
    }


    public function opportunitiesList(Request $request)
    {
        try {
            $user = $request->user();
            $limit = $request->get('limit', config('crm.limit'));

            // 🌍 Language handling
            $lang = $request->get('lang', 'en');
            $translate = $lang !== 'en';

            $roleSlug = $user?->role?->slug;

            // Filters
            $stage_id = $request->stage_id;
            $owner_id = $request->owner_id;
            $opportunity_source = $request->get('opportunity_source', []);
            $opportunity_name = $request->get('opportunity_name', '');
            $opportunity_status_id = $request->get('opportunity_status_id', []);
            $opportunity_value = $request->get('opportunity_value', []);
            $followers_id = $request->get('followers_id', []);

            if (in_array(1, $opportunity_status_id)) {
                $opportunity_status_id[] = null;
            }

            // Followers → opportunity ids
            $opportunityIdsFromFollowers = [];
            if (!empty($followers_id)) {
                $opportunityIdsFromFollowers = OpportunityFollowers::whereIn('follower_id', $followers_id)
                    ->pluck('opportunity_id')
                    ->toArray();
            }

            /**
             * 🔥 BASE QUERY (ONLY REQUIRED DATA)
             */
            $query = Opportunity::query()
                ->orderBy('created_at', 'desc')
                ->select([
                    'id',
                    'opportunity_name',
                    'email',
                    'opportunity_value',
                    'contact_id',
                    'opportunity_stage_id',
                    'opportunity_status_id',
                    'owner_id',
                ])
                ->with([
                    'contact:id,first_name',
                    'opportunityStage:id,name',
                    'opportunityStatus:id,status',
                    'owner:id,first_name,profile_picture',
                    'tags:id,name',
                ]);

            /**
             * 🔐 Role restriction
             */
            if ($roleSlug === 'general_user') {
                $query->where(function ($q) use ($user) {
                    $q->where('owner_id', $user->id)
                        ->orWhereHas(
                            'followers',
                            fn($f) =>
                            $f->where('follower_id', $user->id)
                        );
                });
            }

            /**
             * 🎯 Filters
             */
            $query
                ->when(!empty($owner_id), fn($q) => $q->whereIn('owner_id', $owner_id))
                ->when(!empty($stage_id), fn($q) => $q->where('opportunity_stage_id', $stage_id))
                ->when(!empty($opportunity_status_id), function ($q) use ($opportunity_status_id) {
                    $q->whereIn('opportunity_status_id', $opportunity_status_id);
                    if (in_array(null, $opportunity_status_id, true)) {
                        $q->orWhereNull('opportunity_status_id');
                    }
                })
                ->when(!empty($opportunity_source), fn($q) => $q->whereIn('source_id', $opportunity_source))
                ->when(
                    $opportunity_name,
                    fn($q) =>
                    $q->where('opportunity_name', 'LIKE', "%{$opportunity_name}%")
                )
                ->when(!empty($opportunity_value), fn($q) => $q->whereIn('opportunity_value', $opportunity_value))
                ->when(
                    !empty($opportunityIdsFromFollowers),
                    fn($q) =>
                    $q->whereIn('id', $opportunityIdsFromFollowers)
                );

            $opportunities = $query->paginateData($limit);

            /**
             * ⚡ TRANSLATED RESPONSE (MINIMAL & FAST)
             */
            $opportunities->setCollection(
                $opportunities->getCollection()->map(function ($item) use ($translate, $lang) {

                    return [
                        'id' => $item->id,

                        'opportunity_name' => $translate
                            ? DynamicTranslator::auto_translate($item->opportunity_name, $lang)
                            : $item->opportunity_name,

                        'email' => $item->email,
                        'opportunity_value' => $item->opportunity_value,

                        'contact' => $item->contact ? [
                            'id' => $item->contact->id,
                            'first_name' => $translate
                                ? DynamicTranslator::auto_translate($item->contact->first_name, $lang)
                                : $item->contact->first_name,
                            'profile' => $item->contact->profile,
                        ] : null,

                        'opportunityStage' => $item->opportunityStage ? [
                            'id' => $item->opportunityStage->id,
                            'name' => $translate
                                ? DynamicTranslator::auto_translate($item->opportunityStage->name, $lang)
                                : $item->opportunityStage->name,
                        ] : null,

                        'opportunityStatus' => $item->opportunityStatus ? [
                            'id' => $item->opportunityStatus->id,
                            'status' => $translate
                                ? DynamicTranslator::auto_translate($item->opportunityStatus->status, $lang)
                                : $item->opportunityStatus->status,
                        ] : null,

                        'owner' => $item->owner ? [
                            'id' => $item->owner->id,
                            'first_name' => $translate
                                ? DynamicTranslator::auto_translate($item->owner->first_name, $lang)
                                : $item->owner->first_name,
                            'profile_picture' => $item->owner->profile_picture,
                        ] : null,

                        'tags' => $item->tags->map(fn($tag) => [
                            'id' => $tag->id,
                            'name' => $translate
                                ? DynamicTranslator::auto_translate($tag->name, $lang)
                                : $tag->name,
                        ]),
                    ];
                })
            );

            return apiResponse(
                200,
                'Opportunities retrieved successfully',
                $opportunities
            );
        } catch (\Throwable $e) {
            \Log::error('Opportunity list failed', [
                'error' => $e->getMessage(),
                'user_id' => auth()->user()->id(),
            ]);

            return apiResponse(
                500,
                'Failed to retrieve opportunities',
                ['error' => $e->getMessage()]
            );
        }
    }
    public function bulkTransfer(BulkTransferOpportunitiesRequest $request)
  {
    $ids = $request->opportunity_ids;
    $targetStageId = $request->opportunity_stage_id;

    $opportunities = Opportunity::whereIn('id', $ids)->get();

    $count = 0;

    foreach ($opportunities as $opportunity) {
        $oldStage = $opportunity->opportunity_stage_id;

        if ($oldStage != $targetStageId) {

            // Update stage
            $opportunity->opportunity_stage_id = $targetStageId;

            $opportunity->save();

            $count++;
        }
    }

    return apiResponse(200, "Successfully transferred {$count} opportunities to the new stage.");
}

    public function opportunity_data(Request $request)
    {
        $user = $request->user();
        $owner_id = (array) $request->owner_id;


        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $lang = $request->get('lang', 'en');
        $request->merge([
            'translation' => true,
            'lang' => $lang,
        ]);
        $page = $request->has('page') ? $request->page : 1;
        $roleSlug = $user?->role?->slug;
        $pipeline_id = $request->has('pipeline_id') ? $request->pipeline_id : 4;
        $stage_id = $request->has('stage_id') ? $request->stage_id : 0;
        $opportunity_status_id = $request->has('opportunity_status_id') ? (array) $request->opportunity_status_id : [];
        $opportunity_source = $request->has('opportunity_source') ? (array) $request->opportunity_source : [];
        if (in_array(1, $opportunity_status_id)) {
            $opportunity_status_id[] = null;
        }
        $opportunity_value = $request->has('opportunity_value') ? (array) $request->opportunity_value : [];
        $opportunity_value_range = $request->has('opportunity_value_range') ? (array) $request->opportunity_value_range : [];
        //dd($opportunity_status_id);
        $total = [];
        $count = [];

        $opportunity_stage_name = [];
        $view = $request->view;
        $stage_ids = [];
        $followers_id = $request->has('followers_id') ? (array) $request->followers_id : [];
        $opportunity_list = [];
        if (!empty($followers_id)) {
            $followers_list = OpportunityFollowers::whereIn('follower_id', $followers_id)->select('opportunity_id')->get();
            foreach ($followers_list as $k => $v) {
                $opportunity_list[] = $v->opportunity_id;
            }
        }
        $opportunity_name = $request->has('opportunity_name') ? $request->opportunity_name : ($request->has('name') ? $request->name : '');
        if ($view == 'grid') {
            if ($stage_id == 0) {
                $opportunityStages = OpportunityStage::where('pipline_id', $pipeline_id)
                    ->orderBy('order')
                    ->get();
                foreach ($opportunityStages as $k => $v) {
                    $stage_ids[] = $v->id;
                    $opportunity_stage_name[$v->id] = $v->name;
                    $totalAmount = Opportunity::when(!in_array($roleSlug, ['super_admin', 'administrator']), function ($query) use ($user, $owner_id, $opportunity_status_id) {
                        $query->where(function ($q) use ($user) {
                            $q->where('owner_id', $user->id)
                                ->orWhereHas('followers', function ($followerQuery) use ($user) {
                                    $followerQuery->where('employees.id', $user->id);
                                });
                        });
                    })
                        ->where('opportunity_stage_id', $v->id)
                        ->when(!empty($opportunity_name), function ($q) use ($opportunity_name) {
                            return $q->where('opportunity_name', 'LIKE', '%' . $opportunity_name . '%');
                        })
                        ->when(!empty($opportunity_value), function ($q) use ($opportunity_value) {
                            return $q->whereIn('opportunity_value', $opportunity_value);
                        })
                        ->when(!empty($opportunity_value_range), function ($q) use ($opportunity_value_range) {
                            $q->where(function ($sub) use ($opportunity_value_range) {
                                foreach ($opportunity_value_range as $range) {
                                    if (str_contains($range, '-')) {
                                        [$min, $max] = array_map('floatval', explode('-', $range));
                                        $sub->orWhereBetween('opportunity_value', [$min, $max]);
                                    } elseif (str_ends_with($range, '+')) {
                                        $min = floatval(rtrim($range, '+'));
                                        $sub->orWhere('opportunity_value', '>=', $min);
                                    } else {
                                        $val = floatval($range);
                                        $sub->orWhere('opportunity_value', $val);
                                    }
                                }
                            });
                        })
                        ->when(!empty($opportunity_source), function ($q) use ($opportunity_source) {
                            return $q->whereIn('source_id', $opportunity_source);
                        })
                        ->when(!empty($owner_id), function ($q) use ($owner_id) {
                            return $q->whereIn('owner_id', $owner_id);
                        })
                        ->when(!empty($opportunity_status_id), function ($q) use ($opportunity_status_id) {
                            $includeNull = in_array(null, $opportunity_status_id) || in_array(1, $opportunity_status_id);
                            $statusList = array_filter($opportunity_status_id, fn($v) => !is_null($v));

                            return $q->where(function ($subQ) use ($statusList, $includeNull) {
                                if (!empty($statusList)) {
                                    $subQ->whereIn('opportunity_status_id', $statusList);
                                }
                                if ($includeNull) {
                                    $subQ->orWhereNull('opportunity_status_id');
                                }
                            });
                        })
                        ->when(!empty($followers_id), function ($q) use ($opportunity_list) {
                            return $q->whereIn('id', $opportunity_list);
                        })
                        ->selectRaw("COUNT(*) as total_count, SUM(opportunity_value) as total_amount")->first();
                    $total[$v->id] = $totalAmount->total_amount;
                    $count[$v->id] = $totalAmount->total_count;
                }

                $opportunities = Opportunity::with('source_details', 'owner', 'single_contact', 'selected_opportunityStatus')->fromSub(function ($sub) use ($request, $roleSlug, $user, $stage_ids, $owner_id, $opportunity_status_id, $opportunity_source, $opportunity_value, $opportunity_value_range, $opportunity_list, $followers_id, $opportunity_name) {
                    $filterQuery = Opportunity::query()
                        //->applyFilters($request->all())
                        ->select(
                            'opportunities.*',
                            DB::raw("
                                ROW_NUMBER() OVER (
                                    PARTITION BY opportunity_stage_id
                                    ORDER BY created_at DESC, id DESC
                                ) AS row_num
                            ")
                        );

                    // Role filter
                    if ($roleSlug === "general_user") {
                        $filterQuery->where(function ($q) use ($user) {
                            $q->where('owner_id', $user->id)
                                ->orWhereHas('followers', function ($fq) use ($user) {
                                    $fq->where('employees.id', $user->id);
                                });
                        });
                    }

                    // Stage filter
                    if (!empty($stage_ids)) {
                        $filterQuery->whereIn('opportunity_stage_id', $stage_ids);
                    }
                    // Stage filter
                    if (!empty($owner_id)) {
                        $filterQuery->whereIn('owner_id', $owner_id);
                    }
                    if (!empty($opportunity_status_id)) {

                        $includeNull = in_array(null, $opportunity_status_id) || in_array(1, $opportunity_status_id);

                        // Remove null explicitly from array
                        $statusList = array_filter($opportunity_status_id, fn($v) => !is_null($v));

                        $filterQuery->where(function ($q) use ($statusList, $includeNull) {
                            if (!empty($statusList)) {
                                $q->whereIn('opportunity_status_id', $statusList);
                            }

                            if ($includeNull) {
                                $q->orWhereNull('opportunity_status_id');
                            }
                        });
                    }
                    if (!empty($opportunity_value)) {
                        $filterQuery->whereIn('opportunity_value', $opportunity_value);
                    }
                    if (!empty($opportunity_value_range)) {
                        $filterQuery->where(function ($sub) use ($opportunity_value_range) {
                            foreach ($opportunity_value_range as $range) {
                                if (str_contains($range, '-')) {
                                    [$min, $max] = array_map('floatval', explode('-', $range));
                                    $sub->orWhereBetween('opportunity_value', [$min, $max]);
                                } elseif (str_ends_with($range, '+')) {
                                    $min = floatval(rtrim($range, '+'));
                                    $sub->orWhere('opportunity_value', '>=', $min);
                                } else {
                                    $val = floatval($range);
                                    $sub->orWhere('opportunity_value', $val);
                                }
                            }
                        });
                    }
                    if (!empty($opportunity_source)) {
                        $filterQuery->whereIn('source_id', $opportunity_source);
                    }
                    if (!empty($opportunity_name)) {
                        $filterQuery->where('opportunity_name', 'LIKE', '%' . $opportunity_name . '%');
                    }
                    if (!empty($followers_id)) {
                        $filterQuery->whereIn('id', $opportunity_list);
                    }
                    $sub->from(DB::raw("({$filterQuery->toSql()}) as t"))
                        ->mergeBindings($filterQuery->getQuery());
                }, 'opportunities')
                    ->whereBetween('row_num', [($page - 1) * $limit + 1, $page * $limit])
                    ->orderBy('opportunity_stage_id')
                    ->orderBy('created_at', 'desc')
                    ->get();
                foreach ($opportunities as $k => $v) {

                    if (isset($opportunity_stage_name[$v->opportunity_stage_id]) && isset($opportunity_list[$opportunity_stage_name[$v->opportunity_stage_id]])) {
                        $opportunity_list[$opportunity_stage_name[$v->opportunity_stage_id]][] = array('opportunity_name' => $v->opportunity_name, 'source' => $v->source_details->name ?? '', 'opportunity_amount' => $v->opportunity_value, 'opportunity_id' => $v->id, 'contact_id' => $v->contact_id, 'email' => $v->single_contact->email ?? '', 'phone_no' => $v->single_contact->phone_no ?? '', 'owner_name' => trim($v->owner->first_name . ' ' . ($v->owner->last_name ?? '')), 'contact_name' => trim($v->single_contact->first_name . ' ' . ($v->owner->single_contact->last_name ?? '')), 'status' => $v->selected_opportunityStatus->status ?? '');
                    } else {
                        $opportunity_list[$opportunity_stage_name[$v->opportunity_stage_id]] = ['total' => $total[$v->opportunity_stage_id], "count" => $count[$v->opportunity_stage_id], array('opportunity_name' => $v->opportunity_name, 'source' => $v->source_details->name ?? '', 'opportunity_amount' => $v->opportunity_value, 'opportunity_id' => $v->id, 'contact_id' => $v->contact_id, 'email' => $v->single_contact->email ?? '', 'phone_no' => $v->single_contact->phone_no ?? '', 'owner_name' => trim($v->owner->first_name . ' ' . ($v->owner->last_name ?? '')), 'contact_name' => trim($v->single_contact->first_name . ' ' . ($v->owner->single_contact->last_name ?? '')), 'status' => $v->selected_opportunityStatus->status ?? '')];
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
                                    $followerQuery->where('employees.id', $user->id);
                                });
                        });
                    })
                        ->where('opportunity_stage_id', $v->id)
                        ->when(!empty($opportunity_name), function ($q) use ($opportunity_name) {
                            return $q->where('opportunity_name', 'LIKE', '%' . $opportunity_name . '%');
                        })
                        ->when(!empty($opportunity_value), function ($q) use ($opportunity_value) {
                            return $q->whereIn('opportunity_value', $opportunity_value);
                        })
                        ->when(!empty($opportunity_value_range), function ($q) use ($opportunity_value_range) {
                            $q->where(function ($sub) use ($opportunity_value_range) {
                                foreach ($opportunity_value_range as $range) {
                                    if (str_contains($range, '-')) {
                                        [$min, $max] = array_map('floatval', explode('-', $range));
                                        $sub->orWhereBetween('opportunity_value', [$min, $max]);
                                    } elseif (str_ends_with($range, '+')) {
                                        $min = floatval(rtrim($range, '+'));
                                        $sub->orWhere('opportunity_value', '>=', $min);
                                    } else {
                                        $val = floatval($range);
                                        $sub->orWhere('opportunity_value', $val);
                                    }
                                }
                            });
                        })
                 
                        ->when(!empty($opportunity_source), function ($q) use ($opportunity_source) {
                            return $q->whereIn('source_id', $opportunity_source);
                        })
                        ->when(!empty($owner_id), function ($q) use ($owner_id) {
                            return $q->whereIn('owner_id', $owner_id);
                        })
                        ->when(!empty($opportunity_status_id), function ($q) use ($opportunity_status_id) {
                            $includeNull = in_array(null, $opportunity_status_id) || in_array(1, $opportunity_status_id);
                            $statusList = array_filter($opportunity_status_id, fn($v) => !is_null($v));

                            return $q->where(function ($subQ) use ($statusList, $includeNull) {
                                if (!empty($statusList)) {
                                    $subQ->whereIn('opportunity_status_id', $statusList);
                                }
                                if ($includeNull) {
                                    $subQ->orWhereNull('opportunity_status_id');
                                }
                            });
                        })
                        ->when(!empty($followers_id), function ($q) use ($opportunity_list) {
                            return $q->whereIn('id', $opportunity_list);
                        })
                        ->selectRaw("COUNT(*) as total_count, SUM(opportunity_value) as total_amount")->first();
                    $total[$v->id] = $totalAmount->total_amount;
                    $count[$v->id] = $totalAmount->total_count;
                }


                // Fix: Use source_details relationship
                $opportunities = Opportunity::with('source_details', 'owner', 'single_contact', 'selected_opportunityStatus')
                    ->applyFilters($request->all())
                    ->when($roleSlug == "general_user", function ($query) use ($user) {
                        $query->where(function ($q) use ($user) {
                            // 1️⃣ Check if user is the owner
                            $q->where('owner_id', $user->id)
                                // 2️⃣ OR if user is one of the followers
                                ->orWhereHas('followers', function ($followerQuery) use ($user) {
                                    $followerQuery->where('employees.id', $user->id);
                                });
                        });
                    })
                    ->when(!empty($stage_ids), function ($q) use ($stage_ids) {
                        $q->whereIn('opportunity_stage_id', $stage_ids);
                    })
                    ->reorder()
                    ->orderBy('created_at', 'desc')
                    ->orderBy('id', 'desc')
                    ->paginate($limit);
                //dd($opportunities);
                foreach ($opportunities->items() as $k => $v) {
                    $sourceName = $v->source_details->name ?? '';
                    if (isset($opportunity_list[$opportunity_stage_name[$v->opportunity_stage_id]])) {
                        $opportunity_list[$opportunity_stage_name[$v->opportunity_stage_id]][] = array(
                            'opportunity_name' => $v->opportunity_name,
                            'source' => $sourceName,
                            'opportunity_amount' => $v->opportunity_value,
                            'opportunity_id' => $v->id,
                            'contact_id' => $v->contact_id,
                            'email' => $v->single_contact->email ?? '',
                            'phone_no' => $v->single_contact->phone_no ?? '',
                            'owner_name' => trim($v->owner->first_name . ' ' . ($v->owner->last_name ?? '')),
                            'contact_name' => trim($v->single_contact->first_name . ' ' . ($v->owner->single_contact->last_name ?? '')),
                            'status' => $v->selected_opportunityStatus->status ?? ''
                        );
                    } else {
                        $opportunity_list[$opportunity_stage_name[$v->opportunity_stage_id]] = [
                            'total' => $total[$v->opportunity_stage_id],
                            "count" => $count[$v->opportunity_stage_id],
                            array(
                                'opportunity_name' => $v->opportunity_name,
                                'source' => $sourceName,
                                'opportunity_amount' => $v->opportunity_value,
                                'opportunity_id' => $v->id,
                                'contact_id' => $v->contact_id,
                                'email' => $v->single_contact->email ?? '',
                                'phone_no' => $v->single_contact->phone_no ?? '',
                                'owner_name' => trim($v->owner->first_name . ' ' . ($v->owner->last_name ?? '')),
                                'contact_name' => trim($v->single_contact->first_name . ' ' . ($v->owner->single_contact->last_name ?? '')),
                                'status' => $v->selected_opportunityStatus->status ?? ''
                            )
                        ];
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
                                $followerQuery->where('employees.id', $user->id);
                            });
                    });
                })
                ->when(!empty($stage_id), function ($q) use ($stage_id) {
                    $q->whereIn('opportunity_stage_id', [$stage_id]);
                })
                // Stage filter
                ->when(!empty($owner_id), function ($q) use ($owner_id) {
                    $q->whereIn('owner_id', $owner_id);
                })
                ->when(!empty($opportunity_source), function ($q) use ($opportunity_source) {
                    $q->whereIn('source_id', $opportunity_source);
                })
                ->when(!empty($opportunity_status_id), function ($q) use ($opportunity_status_id) {
                    $q->whereIn('opportunity_status_id', $opportunity_status_id);
                    if (in_array(null, $opportunity_status_id, true)) {
                        $q->orWhereNull('opportunity_status_id');
                    }
                })
                ->when(!empty($opportunity_value), function ($q) use ($opportunity_value) {
                    $q->whereIn('opportunity_value', $opportunity_value);
                })
                ->when(!empty($followers_id), function ($q) use ($opportunity_list) {
                    $q->whereIn('id', $opportunity_list);
                })
                ->paginateData($limit);
        }
        $this->lag_trans($request, $opportunity_list);
        return apiResponse(200, "Opportunities retrived successfully", $this->lag_trans($request, $opportunity_list));
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(OpportunityRequest $request)
    {
        $contact_id = $request->contact_id;
        $contact_data = [];
        $rules = [];
        if (!empty($contact_id)) {
            if (!empty($request->email)) {
                $contact_data['email'] = $request->email;

                $rules['email'] = [
                    'nullable',
                    'email:rfc,dns',
                    Rule::unique("tenant.contacts", "email")->whereNull("deleted_at")
                        ->ignore(id: $contact_id),
                ];
            }
            if (!empty($request->phone_no)) {
                $contact_data['phone_no'] = $request->phone_no;
                //  $rules['phone_no'] = [
                //     'min:5'
                // ];
            }
            if (!empty($contact_data)) {
                $validated = $request->validate($rules);
                Contact::where('id', $contact_id)->update($contact_data);
            }
        }

        // Check for duplicate opportunity in the same pipeline
        // $exists = Opportunity::where('contact_id', $request->contact_id)
        //     ->where('pipline_id', $request->pipline_id)
        //     ->exists();

        // if ($exists) {
        //     return apiResponse(400, "Opportunity already exists for this contact in this pipeline");
        // }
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
        $opportunity->load([
            'additionalContacts',
            'tags',
            'followers',
            'owner',
            'contact'
        ]);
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
        $oldStage = $opportunity->opportunity_stage_id;

        // Update the opportunity
        $opportunity->updateFromRequest($request);

        // Update the associated contact if details were provided
        if ($opportunity->contact_id) {
            $contactData = [];
            if ($request->has('email')) {
                $contactData['email'] = $request->email;
            }
            if ($request->has('phone_no')) {
                $contactData['phone_no'] = $request->phone_no;
            }
            
            if (!empty($contactData)) {
                Contact::where('id', $opportunity->contact_id)->update($contactData);
            }
        }

        $opportunity->refresh()->load('source_details');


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

            if ($oldStatus != $opportunityResource->opportunity_status_id) {

                $this->emailSequenceService->triggerWelcomeEmails(
                    'Opportunity Status Changed',
                    'Opportunity',
                    $opportunity->id
                );
            }

            // Trigger Stage Change Email 
            if ($oldStage != $opportunityResource->opportunity_stage_id) {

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
    private function lag_trans($request, $opportunity_list)
    {
        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
        if (!$translate || empty($opportunity_list)) {
            return $opportunity_list;
        }
        $translated = [];
        $fields = [
            'opportunity_name',
            'source',
            'owner_name',
            'contact_name',
            'status',
        ];
        foreach ($opportunity_list as $stageKey => $stageData) {
            $translatedStageKey = DynamicTranslator::auto_translate($stageKey, $lang);
            if (is_array($stageData) && isset($stageData['total'], $stageData['count'])) {
                $translated[$translatedStageKey] = [
                    'total' => $stageData['total'],
                    'count' => $stageData['count'],
                ];
                foreach ($stageData as $index => $row) {
                    if (!is_numeric($index) || !is_array($row)) {
                        continue;
                    }
                    $translated[$translatedStageKey][$index] = $this->translateRow($fields, $row, $lang);
                }
            } else if (is_array($stageData)) {
                foreach ($stageData as $index => $row) {
                    if (!is_array($row)) {
                        continue;
                    }
                    $translated[$translatedStageKey][$index] = $this->translateRow($fields, $row, $lang);
                }
            }
        }
        return $translated;
    }

    private function translateRow($fields, array $row, string $lang): array
    {

        foreach ($fields as $field) {
            if (!empty($row[$field])) {
                $row[$field] = DynamicTranslator::auto_translate($row[$field], $lang);
            }
        }
        return $row;
    }
    public function storeWithContact(StoreOpportunityContactRequest $request)
    {
        $contact_id = $request->contact_id;
        $contact = null;

        if (empty($contact_id)) {
            // Find existing contact by email or phone if provided
            $query = Contact::query();
            if ($request->email || $request->phone_no) {
                $query->where(function ($q) use ($request) {
                    if ($request->email) {
                        $q->where('email', $request->email);
                    }
                    if ($request->phone_no) {
                        $q->orWhere('phone_no', $request->phone_no);
                    }
                });
                $contact = $query->whereNull('deleted_at')->first();
            }

            if ($contact) {
                $contact_id = $contact->id;
                $request->merge(['contact_id' => $contact_id]);
            } else {
                $source_id = $this->getLeadSourceId($request);
                $contactData = [
                    'first_name' => $request->first_name,
                    'last_name' => $request->last_name,
                    'full_name' => $request->first_name . ' ' . $request->last_name,
                    'email' => $request->email,
                    'phone_no' => $request->phone_no,
                    'source_id' => $source_id,
                    'record_status' => 1,
                    'created_by' => auth()->user()->id,
                ];
                $contact = Contact::create($contactData);
                $contact_id = $contact->id;
                $request->merge(['contact_id' => $contact_id]);
            }
        } else {
            $contact = Contact::find($contact_id);
            if ($contact) {
                $contact_update = [];
                if ($request->email && $request->email !== $contact->email) {
                    $exists = Contact::where('email', $request->email)->where('id', '!=', $contact_id)->whereNull('deleted_at')->exists();
                    if (!$exists) {
                        $contact_update['email'] = $request->email;
                    }
                }
                if ($request->phone_no && $request->phone_no !== $contact->phone_no) {
                    $exists = Contact::where('phone_no', $request->phone_no)->where('id', '!=', $contact_id)->whereNull('deleted_at')->exists();
                    if (!$exists) {
                        $contact_update['phone_no'] = $request->phone_no;
                    }
                }
                $source_id = $this->getLeadSourceId($request);
                if ($source_id) {
                    $contact_update['source_id'] = $source_id;
                }
                if (!empty($contact_update)) {
                    $contact->update($contact_update);
                }
                $contact_id = $contact->id;
                $request->merge(['contact_id' => $contact_id]);
            }
        }

        $request->merge(['contact_id' => $contact_id]);
        $request->merge(['source_id' => $this->getLeadSourceId($request)]);

        $opportunity = Opportunity::createFromRequest($request);


        $opportunity = new OpportunityResource($opportunity);
        try {
            $this->emailSequenceService->triggerWelcomeEmails('Opportunity Created', 'Opportunity', $opportunity->id);
        } catch (\Exception $e) {
        }

        return apiResponse(200, "Opportunity saved successfully", $opportunity);
    }
    private function getLeadSourceId($request)
    {
        $sourceValue = $request->source_id ?? $request->opportunity_source;

        if (empty($sourceValue)) {
            return null;
        }

        // If it's a numeric ID, check if it exists
        if (is_numeric($sourceValue)) {
            $source = LeadSource::find($sourceValue);
            if ($source) {
                return $source->id;
            }
        }

        // Otherwise, treat as a name and find-or-create
        $source = LeadSource::where('name', $sourceValue)->whereNull('deleted_at')->first();

        if (!$source) {
            $source = LeadSource::create([
                'name' => $sourceValue,
                'status' => 'active', // Assuming default status
                'record_status' => 1,
            ]);
        }

        return $source->id;
    }
    public function getPriorityList(Request $request)
    {
        $lang = $request->get('lang', 'en');
        $request->merge([
            'translation' => true,
            'lang' => $lang,
        ]);
        $priorities = collect(PriorityEnum::cases())->map(function ($case) use ($lang) {
            return [
                'key'   => $case->value,
                'label' => DynamicTranslator::auto_translate(
                    ucfirst(strtolower(explode('-', $case->value)[1] ?? $case->value)),
                    $lang
                ),
            ];
        });
        return apiResponse(200, 'Opportunity priorities fetched successfully.', $priorities);
    }
}

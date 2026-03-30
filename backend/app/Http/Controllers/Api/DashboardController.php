<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Employee;
use App\Models\Tenant\Role;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Permission;
use Illuminate\Http\Request;
use App\Services\OpportunityService;
use Illuminate\Support\Str;
use App\Models\Tenant\Task;
use Carbon\Carbon;
use App\Helpers\DynamicTranslator;

class DashboardController extends Controller
{
    /**
     * Display dashboard summary data
     */
    public function index(Request $request)
{
    try {
        $user = $request->user();

        // ✅ Params
        $filter = $request->get('filter', 'monthly');
        $type   = $request->get('type');

        // ✅ ADD custom support here
        if (!in_array($filter, ['weekly', 'monthly', 'custom'])) {
            $filter = 'monthly';
        }

        $startDate = $request->get('start_date');
        $endDate   = $request->get('end_date');

        // ✅ Fix: ensure custom dates are valid
        if ($filter === 'custom') {
            if (!$startDate || !$endDate) {
                return response()->json([
                    'code' => 400,
                    'message' => 'Start date and end date are required for custom filter'
                ], 400);
            }

            // normalize format
            $startDate = \Carbon\Carbon::parse($startDate)->toDateString();
            $endDate   = \Carbon\Carbon::parse($endDate)->toDateString();
        }

        // ✅ Date fallback (only if NOT custom)
        if ($filter === 'weekly') {
            $startDate = now()->startOfWeek()->toDateString();
            $endDate   = now()->endOfWeek()->toDateString();

        } elseif ($filter === 'monthly') {
            $startDate = now()->startOfMonth()->toDateString();
            $endDate   = now()->endOfMonth()->toDateString();
        }

        // ✅ Profile
        $profileResponse = app(BusinessProfileController::class)
            ->getBusinessProfile($request);
        $profile = $profileResponse->getData(true);

        $types = $type ? explode(',', $type) : [];

        // ✅ PASS DATES TO ALL SERVICES (IMPORTANT 🔥)

        $closedRevenueStats = (empty($types) || in_array('revenue', $types)) 
            ? app(OpportunityService::class)
                ->getClosedRevenueStats($user, $filter, $startDate, $endDate) 
            : null;

        $pipelinedRevenueStats = (empty($types) || in_array('pipeline', $types)) 
            ? app(OpportunityService::class)
                ->getPiplenedRevenueStats($user, $filter, $startDate, $endDate) 
            : null;

        $conversionStats = (empty($types) || in_array('conversion', $types)) 
            ? app(OpportunityService::class)
                ->getConversionStats($user, $filter, $startDate, $endDate) 
            : null;

        $contactStats = (empty($types) || in_array('contact', $types)) 
            ? app(OpportunityService::class)
                ->getContactStats($user, $filter, $startDate, $endDate) 
            : null;

        return response()->json([
            'status' => 'success',
            'message' => 'Dashboard data retrieved successfully',
            'data' => [
                'user' => [
                    'name' => $profile['data']['company']['name'] ?? 'N/A',
                ],
                'metrics' => [
                    'revenue_closed'  => $closedRevenueStats,
                    'pipeline_status' => $pipelinedRevenueStats,
                    'conversion_rate' => $conversionStats,
                    'new_leads'       => $contactStats,
                ],
                'context' => [
                    'filter' => $filter,
                    'type' => $type,
                    'start_date' => $startDate,
                    'end_date' => $endDate,
                ],
            ],
        ]);

    } catch (\Exception $e) {
        return response()->json([
            'code' => 500,
            'message' => 'Something went wrong',
            'error' => $e->getMessage(),
        ], 500);
    }
}


    public function task_list(Request $request)
    {
        try {
            $limit = $request->get('limit', 5);
            $page  = $request->get('page', 1);
            $lang = $request->get('lang', 'en');
            $filter = $request->get('task_filter', 'today');
            $timezone = getUserOrCompanyTimezone();

            $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);

            $user = $request->user();
            $roleSlug = $user?->role?->slug;

            $query = Task::query()->select([
                'id',
                'title',
                'description',
                'due_date',
                'end_time',
                'created_at',
                'contact_id',
                'status',
                'priority',
                'assigned_to',
            ])->with(['assignee:id,first_name,last_name']);

            // Exclude completed tasks from pending dashboard lists
            $query->onlyPending();

            // Role Access
            if (!in_array($roleSlug, ['super_admin', 'administrator'])) {
                $query->where(function ($q) use ($user) {
                    $q->where('created_by', $user->id)
                      ->orWhere('assigned_to', $user->id);
                });
            }

            // Date Filters (Scoped to This Month)
            $query->whereTaskFilter($filter);

            // Determine ordering based on filter
            if ($filter == 'overdue') {
                $query->orderBy('due_date', 'desc')
                      ->orderBy('end_time', 'desc');
            } elseif ($filter == 'upcoming') {
                $query->orderBy('due_date', 'asc')
                      ->orderBy('end_time', 'asc');
            } else {
                // Today: show earliest remaining tasks first
                $query->orderBy('due_date', 'asc')
                      ->orderBy('end_time', 'asc');
            }

            $tasks = $query->paginate($limit);

            $now = Carbon::now($timezone);
            $todayDate = $now->toDateString();
            $tomorrowDate = $now->copy()->addDay()->toDateString();

            $formattedTasks = collect($tasks->items())->map(function($task) use ($lang, $timezone, $now, $todayDate, $tomorrowDate) {
                $dueDateRaw = $task->getRawOriginal('due_date');

                if (!$dueDateRaw) {
                    $formattedDate = 'No Due Date';
                } else {
                    $parsedDate = Carbon::parse($dueDateRaw, $timezone)->toDateString();
                    if ($parsedDate === $todayDate) {
                        $formattedDate = 'Today';
                    } elseif ($parsedDate === $tomorrowDate) {
                        $formattedDate = 'Tomorrow';
                    } else {
                        $formattedDate = Carbon::parse($dueDateRaw, $timezone)->format('M d');
                    }
                }

                $isOverdue = false;
                if ($dueDateRaw) {
                    if ($dueDateRaw < $todayDate) {
                        $isOverdue = true;
                    } elseif ($dueDateRaw === $todayDate && $task->end_time) {
                        $endDateTime = Carbon::parse($dueDateRaw.' '.$task->end_time, $timezone);
                        $isOverdue = $endDateTime->lt($now);
                    }
                }

                $assigneeName = optional($task->assignee)->first_name
                    ? trim($task->assignee->first_name . ' ' . ($task->assignee->last_name ?? ''))
                    : null;

                return [
                    'id' => $task->id,
                    'contact_id' => $task->contact_id,
                    'title' => DynamicTranslator::auto_translate($task['title'], $lang),
                    'description' => DynamicTranslator::auto_translate($task['description'], $lang),
                    'formatted_created_at' => DynamicTranslator::auto_translate($formattedDate, $lang),
                    'status' => $task->status,
                    'priority' => $task->priority,
                    'is_overdue' => $isOverdue,
                    'assignee' => $assigneeName,
                ];
            });

            return response()->json([
                'status' => 'success',
                'message' => 'Tasks retrieved successfully',
                'data' => [
                    'open_tasks' => $formattedTasks,
                    // Duplicate pagination inside data for frontend convenience
                    'meta' => [
                        'current_page' => $tasks->currentPage(),
                        'last_page'    => $tasks->lastPage(),
                        'per_page'     => $tasks->perPage(),
                        'total'        => $tasks->total(),
                    ],
                    'links' => [
                        'first' => $tasks->url(1),
                        'last'  => $tasks->url($tasks->lastPage()),
                        'prev'  => $tasks->previousPageUrl(),
                        'next'  => $tasks->nextPageUrl(),
                    ],
                ],
                'meta' => [
                    'current_page' => $tasks->currentPage(),
                    'last_page'    => $tasks->lastPage(),
                    'per_page'     => $tasks->perPage(),
                    'total'        => $tasks->total(),
                ],
                'links' => [
                    'first' => $tasks->url(1),
                    'last'  => $tasks->url($tasks->lastPage()),
                    'prev'  => $tasks->previousPageUrl(),
                    'next'  => $tasks->nextPageUrl(),
                ],
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'code' => 500,
                'message' => 'Something went wrong',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function revenue_chart(Request $request)
    {
        try {
            $limit = $request->get('limit', config('crm.limit'));

            $startDate = $request->get('start_date', now()->startOfMonth()->toDateString());
            $endDate   = $request->get('end_date', now()->endOfMonth()->toDateString());
            // Revenue chart
            $user = $request->user();
            $revenueData = app(OpportunityService::class)->getRevenueChart(
                new Request(['start_date' => $startDate, 'end_date' => $endDate]), $user
            );
            $revenueArray = $revenueData->getData(true);


            $response = [
                'total_revenue_chart' => [
                    'total_revenue' => $revenueArray['total_revenue'] ?? [],
                    'data'   => $revenueArray['data'] ?? [],
                ],
            ];

            return response()->json([
                'status' => 'success',
                'message' => 'Dashboard data retrieved successfully',
                'data'   => $response
            ]);


        } catch (\Exception $e) {
            return response()->json([
                'code'    => 500,
                'message' => 'Something went wrong',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }
    public function sales_pipeline(Request $request)
    {
        try {
            $limit = $request->get('limit', config('crm.limit'));
            $lang = $request->get('lang', 'en');

                $request->merge([
                        'translation' => true,
                        'lang' => $lang,
                    ]);

            $startDate = $request->get('start_date', now()->startOfMonth()->toDateString());
            $endDate   = $request->get('end_date', now()->endOfMonth()->toDateString());
            $user = $request->user();

         
            $pipelineStats = app(OpportunityService::class)->getPipelineRevenueStats($request,$user);

            
            $response = [
               'sales_pipeline' => $pipelineStats ?? [],
            ];

            return response()->json([
                'status' => 'success',
                'message' => 'Dashboard data retrieved successfully',
                'data'   => $response
            ]);


        } catch (\Exception $e) {
            return response()->json([
                'code'    => 500,
                'message' => 'Something went wrong',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }
    public function lead_report(Request $request)
    {
        try {
            $limit = $request->get('limit', config('crm.limit'));

            $startDate = $request->get('start_date', now()->startOfMonth()->toDateString());
            $endDate   = $request->get('end_date', now()->endOfMonth()->toDateString());

            $user = $request->user();
            // Fetch source and pipeline stats
            $sourceStats = app(OpportunityService::class)->getSourceStats($request,$user);

            $response = [
               'lead_source_report' => $sourceStats['data'] ?? [],
            ];

            return response()->json([
                'status' => 'success',
                'message' => 'Dashboard data retrieved successfully',
                'data'   => $response
            ]);


        } catch (\Exception $e) {
            return response()->json([
                'code'    => 500,
                'message' => 'Something went wrong',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }
}
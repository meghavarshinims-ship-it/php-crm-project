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
        $type   = $request->get('type'); // pipeline | revenue | conversion | contact

        // ✅ Validate filter
        if (!in_array($filter, ['weekly', 'monthly'])) {
            $filter = 'monthly';
        }

        // ✅ Date range switch (for logging/debug only)
        switch ($filter) {
            case 'weekly':
                $startDate = now()->startOfWeek()->toDateString();
                $endDate   = now()->endOfWeek()->toDateString();
                break;

            case 'monthly':
            default:
                $startDate = now()->startOfMonth()->toDateString();
                $endDate   = now()->endOfMonth()->toDateString();
                break;
        }

        // ✅ Fetch business profile
        $profileResponse = app(BusinessProfileController::class)
            ->getBusinessProfile($request);
        $profile = $profileResponse->getData(true);

        // ✅ Fetch stats based on type (if provided), otherwise fetch all
        $types = $type ? explode(',', $type) : [];

        $closedRevenueStats = (empty($types) || in_array('revenue', $types)) 
            ? app(OpportunityService::class)->getClosedRevenueStats($user, $filter) 
            : null;

        $pipelinedRevenueStats = (empty($types) || in_array('pipeline', $types)) 
            ? app(OpportunityService::class)->getPiplenedRevenueStats($user, $filter) 
            : null;

        $conversionStats = (empty($types) || in_array('conversion', $types)) 
            ? app(OpportunityService::class)->getConversionStats($user, $filter) 
            : null;

        $contactStats = (empty($types) || in_array('contact', $types)) 
            ? app(OpportunityService::class)->getContactStats($user, $filter) 
            : null;

        // ✅ Final response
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
                // 🔍 Info for frontend toggle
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
            $lang = $request->get('lang', 'en');
            $filter = $request->get('task_filter', 'today');

            $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);

            $user = $request->user();
            $roleSlug = $user?->role?->slug;

            $query = Task::query()->select(['id', 'title', 'description', 'due_date', 'end_time', 'created_at', 'contact_id', 'status', 'priority']);

            // Exclude completed tasks from pending dashboard lists
            $query->onlyPending();

            // Role Access
            if (!in_array($roleSlug, ['super_admin', 'administrator'])) {
                $query->where('created_by', $user->id);
            }

            // Date Filters (Scoped to This Month)
            $timezone = request()->header('timezone') ?? request()->timezone;
            if (!$timezone) {
                $timezone = function_exists('getUserOrCompanyTimezone') ? getUserOrCompanyTimezone() : 'Asia/Kolkata';
            }
            if (empty($timezone) || $timezone === 'UTC') {
                $timezone = 'Asia/Kolkata';
            }
            $now = Carbon::now($timezone);
            $today = $now->copy()->startOfDay();
            $currentTimeString = $now->toTimeString();
            $startOfMonth = $now->copy()->startOfMonth();
            $endOfMonth = $now->copy()->endOfMonth();

            if ($filter == 'today') {
                $query->whereDate('due_date', $today)
                      ->where(function($q) use ($currentTimeString) {
                          $q->whereNull('end_time')
                            ->orWhereTime('end_time', '>=', $currentTimeString);
                      });
            } elseif ($filter == 'upcoming') {
                $query->whereDate('due_date', '>', $today)
                      ->whereDate('due_date', '<=', $endOfMonth);
            } elseif ($filter == 'overdue') {
                $query->where(function($q) use ($startOfMonth, $today, $currentTimeString) {
                    // Strictly before today
                    $q->where(function($q2) use ($startOfMonth, $today) {
                        $q2->whereDate('due_date', '<', $today)
                           ->whereDate('due_date', '>=', $startOfMonth);
                    });
                    
                    // Today but time has passed
                    $q->orWhere(function($q2) use ($today, $currentTimeString) {
                        $q2->whereDate('due_date', $today)
                           ->whereNotNull('end_time')
                           ->whereTime('end_time', '<', $currentTimeString);
                    });
                });
            }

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

            $tasks = $query->limit($limit)
                           ->get();

            $formattedTasks = $tasks->map(function($task) use ($lang) {
                $dueDate = $task->due_date;
                
                if (!$dueDate) {
                     $formattedDate = 'No Due Date';
                } else {
                    if ($dueDate->isToday()) {
                        $formattedDate = 'Today';
                    } elseif ($dueDate->isTomorrow()) {
                        $formattedDate = 'Tomorrow';
                    } else {
                        $formattedDate = $dueDate->format('M d'); 
                    }
                }

                $isOverdue = false;
                if ($dueDate) {
                    if ($dueDate->isPast() && !$dueDate->isToday()) {
                        $isOverdue = true;
                    } elseif ($dueDate->isToday() && $task->end_time) {
                        // Check if current time is past the end_time
                        $isOverdue = Carbon::parse($task->end_time)->isPast();
                    }
                }

                return [
                    'id' => $task->id,
                    'contact_id' => $task->contact_id,
                    'title' => DynamicTranslator::auto_translate($task['title'], $lang),
                    'description' => DynamicTranslator::auto_translate($task['description'], $lang),
                    'formatted_created_at' => DynamicTranslator::auto_translate($formattedDate, $lang),
                    'status' => $task->status,
                    'priority' => $task->priority,
                    'is_overdue' => $isOverdue
                ];
            });

            return response()->json([
                'status' => 'success',
                'message' => 'Tasks retrieved successfully',
                'data' => [
                    'open_tasks' => $formattedTasks
                ]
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

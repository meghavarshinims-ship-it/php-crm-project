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
            $limit = $request->get('limit', config('crm.limit'));
            $lang = $request->get('lang', 'en');

                $request->merge([
                        'translation' => true,
                        'lang' => $lang,
                    ]);
            // Fetch tasks
            $tasksRequest = new Request(['all_tasks' => true, 'limit' => $limit]);
            $allTasks = app(TasksController::class)->index($tasksRequest);
            $allTasksArray = $allTasks->getData(true);

            // Transform data and order by created_at descending
            $tasks = collect($allTasksArray['data'] ?? [])
                ->sortByDesc('created_at') // latest first
                ->take(5) // limit to 5 tasks
                ->map(function($task)  use ($lang) {
                    $createdAt = Carbon::parse($task['created_at']);

                    if ($createdAt->isToday()) {
                        $formattedDate = 'Today';
                    } elseif ($createdAt->isTomorrow()) {
                        $formattedDate = 'Tomorrow';
                    } else {
                        $formattedDate = $createdAt->format('M d'); // e.g., Aug 25
                    }

                    return [
                        'title' => DynamicTranslator::auto_translate($task['title'], $lang), // $task['title'],
                        'description' => DynamicTranslator::auto_translate(Str::limit(strip_tags($task['description']), 35, '...'), $lang),
                        'formatted_created_at' => DynamicTranslator::auto_translate($formattedDate, $lang), // $formattedDate,
                    ];
                });

            $response = [
                'open_tasks' => $tasks->values(), // reset keys
            ];

            return response()->json([
                'status' => 'success',
                'message' => 'Tasks retrieved successfully',
                'data' => $response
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

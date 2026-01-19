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
            $limit = $request->get('limit', config('crm.limit'));
            $user = $request->user();
            // Fetch opportunities with pagination
            // $opportunities = app(OpportunityService::class)
            //     ->getOpportunities([], $request->user(), $limit);

            // // Calculate total closed revenue
            // $totalClosedRevenue = 0;

            // foreach ($opportunities->collection as $opportunityResource) {
            //     $opportunity = $opportunityResource->resource;

            //     // Check if opportunityStatus exists and is 'won'
            //     if ($opportunity->opportunityStatus && strtolower($opportunity->opportunityStatus->status) === 'won') {
            //         $totalClosedRevenue += (float) $opportunity->opportunity_value;
            //     }
            // }

            


            // // Calculate total revenue for won opportunities


            // // Fetch stats
            

            // // Determine date range for revenue and pipeline reports
            // $startDate = $request->get('start_date', now()->startOfMonth()->toDateString());
            // $endDate   = $request->get('end_date', now()->endOfMonth()->toDateString());

            // // Fetch source and pipeline stats
            // $sourceStats = app(OpportunityService::class)->getSourceStats($request);
            // $pipelineStats = app(OpportunityService::class)->getPipelineRevenueStats($request);

            // // Revenue chart
            // $revenueData = app(OpportunityService::class)->getRevenueChart(
            //     new Request(['start_date' => $startDate, 'end_date' => $endDate])
            // );
            // $revenueArray = $revenueData->getData(true);

            // // Fetch tasks
            // $tasksRequest = new Request(['all_tasks' => true, 'limit' => 10]);
            // $allTasks = app(TasksController::class)->index($tasksRequest);
            // $allTasksArray = $allTasks->getData(true);

            // // Fetch business profile
            $profileResponse = app(BusinessProfileController::class)->getBusinessProfile($request);
            $profile = $profileResponse->getData(true);

            $closedRevenueStats = app(OpportunityService::class)->getClosedRevenueStats($user);
            $pipelinedRevenueStats = app(OpportunityService::class)->getPiplenedRevenueStats($user);
            $conversionStats = app(OpportunityService::class)->getConversionStats($user);
            $contactStats = app(OpportunityService::class)->getContactStats($user);

            // Build final response 
            $response = [
                'user' => [
                    'name' => $profile['data']['company']['name'] ?? 'N/A',
                ],
                'metrics' => [
                    'revenue_closed' => $closedRevenueStats,
                    'pipeline_status' => $pipelinedRevenueStats,
                    'new_leads'      => $contactStats,
                    'conversion_rate'=> $conversionStats,
                   
                ],
                // 'total_revenue_chart' => [
                //     'labels' => $revenueArray['labels'] ?? [],
                //     'data'   => $revenueArray['data'] ?? [],
                // ],
                // 'sales_pipeline' => $pipelineStats['data'] ?? [],
                // 'open_tasks' => $allTasksArray['data'] ?? [],
                // 'lead_source_chart' => $sourceStats['data'] ?? [],
                // 'recent_activity' => [
                //     'Meeting Scheduled with Acme Corp',
                //     'Proposal Sent to Bright Solutions',
                //     'Lead Assigned: John Doe',
                //     'Deal Closed - Won',
                //     'Customer Support Case Resolved',
                // ],
                // 'lead_source_report' => $sourceStats['data'] ?? [],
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
               'meta' => $sourceStats['meta'] ?? null,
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

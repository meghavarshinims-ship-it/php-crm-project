<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\EmailCampaign;
use App\Models\Tenant\EmailStatistic;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use App\Models\Tenant\EmailMarketing;
use App\Http\Requests\EmailMarketingRequest;
use App\Http\Resources\EmailMarketingResource;

class EmailMarketingController extends Controller
{
    public function getStatistics(Request $request): JsonResponse
    {

        $request->validate([
            'campaign_id' => 'nullable|exists:email_campaigns,id',
            'template_id' => 'nullable|exists:email_templates,id',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'period' => 'nullable|in:7d,30d,90d,all'
        ]);

        try {
            $query = EmailCampaign::query();

            // Filter by campaign if specified
            if ($request->campaign_id) {
                $query->where('id', $request->campaign_id);
            }

            // Filter by date range
            $startDate = $request->start_date ? Carbon::parse($request->start_date) : null;
            $endDate = $request->end_date ? Carbon::parse($request->end_date) : null;

            if (!$startDate && $request->period) {
                switch ($request->period) {
                    case '7d':
                        $startDate = Carbon::now()->subDays(7);
                        break;
                    case '30d':
                        $startDate = Carbon::now()->subDays(30);
                        break;
                    case '90d':
                        $startDate = Carbon::now()->subDays(90);
                        break;
                }
            }

            if ($startDate) {
                $query->where('created_at', '>=', $startDate);
            }
            if ($endDate) {
                $query->where('created_at', '<=', $endDate);
            }

            $campaigns = $query->with(['recipients'])->get();

            // Calculate overall statistics
            $totalSent = $campaigns->sum('sent_count');
            $totalDelivered = $campaigns->sum('delivered_count');
            $totalOpened = $campaigns->sum('opened_count');
            $totalClicked = $campaigns->sum('clicked_count');
            $totalBounced = $campaigns->sum('bounced_count');
            $totalUnsubscribed = $campaigns->sum('unsubscribed_count');

            $overallStats = [
                'total_campaigns' => $campaigns->count(),
                'total_templates_used' => $campaigns->pluck('template_id')->unique()->count(),
                'total_sent' => $totalSent,
                'total_delivered' => $totalDelivered,
                'total_opened' => $totalOpened,
                'total_clicked' => $totalClicked,
                'total_bounced' => $totalBounced,
                'total_unsubscribed' => $totalUnsubscribed,
                'delivery_rate' => $totalSent > 0 ? round(($totalDelivered / $totalSent) * 100, 2) : 0,
                'open_rate' => $totalDelivered > 0 ? round(($totalOpened / $totalDelivered) * 100, 2) : 0,
                'click_rate' => $totalOpened > 0 ? round(($totalClicked / $totalOpened) * 100, 2) : 0,
                'bounce_rate' => $totalSent > 0 ? round(($totalBounced / $totalSent) * 100, 2) : 0,
                'unsubscribe_rate' => $totalSent > 0 ? round(($totalUnsubscribed / $totalSent) * 100, 2) : 0,
            ];

            // Get daily statistics for charts
            $dailyStats = EmailStatistic::query()
                ->when($request->campaign_id, fn($q) => $q->where('campaign_id', $request->campaign_id))
                ->when($startDate, fn($q) => $q->where('date', '>=', $startDate))
                ->when($endDate, fn($q) => $q->where('date', '<=', $endDate))
                ->orderBy('date')
                ->get()
                ->groupBy('date')
                ->map(function ($stats) {
                    return [
                        'date' => $stats->first()->date,
                        'sent' => $stats->sum('sent_count'),
                        'delivered' => $stats->sum('delivered_count'),
                        'opened' => $stats->sum('opened_count'),
                        'clicked' => $stats->sum('clicked_count'),
                        'bounced' => $stats->sum('bounced_count'),
                        'unsubscribed' => $stats->sum('unsubscribed_count'),
                    ];
                })
                ->values();

            // Campaign performance
            $campaignStats = $campaigns->map(function ($campaign) {
                return [
                    'id' => $campaign->id,
                    'name' => $campaign->name,
                    'sent_count' => $campaign->sent_count,
                    'delivered_count' => $campaign->delivered_count,
                    'opened_count' => $campaign->opened_count,
                    'clicked_count' => $campaign->clicked_count,
                    'bounced_count' => $campaign->bounced_count,
                    'delivery_rate' => $campaign->delivery_rate,
                    'open_rate' => $campaign->open_rate,
                    'click_rate' => $campaign->click_rate,
                    'bounce_rate' => $campaign->bounce_rate,
                    'unsubscribe_rate' => $campaign->unsubscribe_rate,
                ];
            });

            // Template performance statistics
            $templateStats = $this->getTemplateStatistics($campaigns);

            // Get engagement summary data
            $engagementSummary = $this->getEngagementSummaryData($campaigns);

            // Get performance analysis data
            $performanceAnalysis = $this->getPerformanceAnalysisData($campaigns);

            return apiResponse(200, "Email marketing statistics retrieved successfully", [
                'engagement_summary' => $engagementSummary,
                'performance_analysis' => $performanceAnalysis,
                'overall_stats' => $overallStats,
                'daily_stats' => $dailyStats,
                'campaign_stats' => $campaignStats,
                'template_stats' => $templateStats,
            ]);
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to fetch statistics", null, $e->getMessage());
        }
    }

    public function index(Request $request): JsonResponse
    {
        $limit = $request->get('limit', 20);
        $campaigns = EmailMarketing::with(['timezone'])
            ->where('record_status', 1)
            ->when($request->search, function ($query, $search) {
                $query->where('name', 'like', "%{$search}%");
            })
            ->when($request->status, function ($query, $status) {
                $query->where('status', $status);
            })
            ->orderBy('id', 'desc')
            ->paginate($limit);

        // Transform results using the Resource with 'list' view
        $campaigns->getCollection()->transform(function ($campaign) {
            return new EmailMarketingResource($campaign, 'list');
        });

        return apiResponse(200, "Campaign schedules retrieved successfully", $campaigns);
    }

    public function store(EmailMarketingRequest $request): JsonResponse
    {
        try {
            $campaign = EmailMarketing::create($request->validated());
            return apiResponse(200, "Campaign schedule created successfully", new EmailMarketingResource($campaign->load('timezone')));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to create campaign schedule", null, $e->getMessage());
        }
    }

    public function show(Request $request, EmailMarketing $email_marketing): JsonResponse
    {
        if ($request->type == 'settings') {
            return apiResponse(200, "Campaign schedule retrieved successfully", [
                'campaign' => new EmailMarketingResource($email_marketing->load('timezone', 'settings')),
                'email_marketing_data' => [
                    'id' => $email_marketing->id,
                    'name' => $email_marketing->name,
                    'created_at' => $email_marketing->created_at,
                    'updated_at' => $email_marketing->updated_at,
                ]
            ]);
        }
        return apiResponse(200, "Campaign schedule retrieved successfully", new EmailMarketingResource($email_marketing->load('timezone')));
    }

    public function update(EmailMarketingRequest $request, EmailMarketing $email_marketing): JsonResponse
    {
        try {
            $email_marketing->update($request->validated());
            return apiResponse(200, "Campaign schedule updated successfully", new EmailMarketingResource($email_marketing->load('timezone')));
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to update campaign schedule", null, $e->getMessage());
        }
    }

    public function destroy(EmailMarketing $email_marketing): JsonResponse
    {
        try {
            // Delete related email marketing settings
            $email_marketing->settings()->delete();

            // Soft delete the campaign
            $email_marketing->update(['record_status' => 0]);

            return apiResponse(200, "Campaign schedule and associated settings deleted successfully");
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to delete campaign schedule", null, $e->getMessage());
        }
    }

    public function toggleStatus(Request $request, EmailMarketing $email_marketing): JsonResponse
    {
        $email_marketing->update(['is_active' => $request->get('is_active', !$email_marketing->is_active)]);

        $status = $email_marketing->is_active ? 'activated' : 'deactivated';
        return apiResponse(200, "Campaign schedule {$status} successfully", $email_marketing);
    }
    public function getreport(Request $request): JsonResponse
    {
        try {
            $campaigns = EmailMarketing::where('record_status', 1)
                ->selectRaw('
                COALESCE(SUM(leads_count), 0) as leads_count,
                COALESCE(SUM(contacts_count), 0) as contacts_count,
                COALESCE(SUM(track_count), 0) as track_count,
                COALESCE(SUM(replies_count), 0) as replies_count,
                COALESCE(SUM(positive_count), 0) as positive_count,
                COALESCE(SUM(emails_count), 0) as emails_count,
                COALESCE(SUM(progress), 0) as progress
            ')
                ->first(); // ✅ single row

            dd($campaigns);

            $statistics = $this->getStatisticsData($campaigns);
            $templateStatistics = $this->getTemplateStatistics($campaigns);

            return apiResponse(200, "Statistics retrieved successfully", [
                'statistics' => $statistics,
                'template_statistics' => $templateStatistics,
            ]);
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to fetch statistics", null, $e->getMessage());
        }
    }
    protected function getTemplateStatistics($campaigns): array
    {
        // Group campaigns by template
        $templateGroups = $campaigns->groupBy('template_id');

        $templateStats = [];

        foreach ($templateGroups as $templateId => $templateCampaigns) {
            $template = $templateCampaigns->first()->template;

            $totalSent = $templateCampaigns->sum('sent_count');
            $totalDelivered = $templateCampaigns->sum('delivered_count');
            $totalOpened = $templateCampaigns->sum('opened_count');
            $totalClicked = $templateCampaigns->sum('clicked_count');
            $totalBounced = $templateCampaigns->sum('bounced_count');
            $totalUnsubscribed = $templateCampaigns->sum('unsubscribed_count');

            $templateStats[] = [
                'template_id' => $templateId,
                'template_name' => $template->name ?? 'Unknown Template',
                'template_subject' => $template->subject ?? '',
                'template_category' => $template->category ?? 'Uncategorized',
                'campaigns_count' => $templateCampaigns->count(),
                'total_sent' => $totalSent,
                'total_delivered' => $totalDelivered,
                'total_opened' => $totalOpened,
                'total_clicked' => $totalClicked,
                'total_bounced' => $totalBounced,
                'total_unsubscribed' => $totalUnsubscribed,
                'delivery_rate' => $totalSent > 0 ? round(($totalDelivered / $totalSent) * 100, 2) : 0,
                'open_rate' => $totalDelivered > 0 ? round(($totalOpened / $totalDelivered) * 100, 2) : 0,
                'click_rate' => $totalOpened > 0 ? round(($totalClicked / $totalOpened) * 100, 2) : 0,
                'bounce_rate' => $totalSent > 0 ? round(($totalBounced / $totalSent) * 100, 2) : 0,
                'avg_open_rate' => $templateCampaigns->avg('open_rate'),
                'avg_click_rate' => $templateCampaigns->avg('click_rate'),
                'avg_unsubscribe_rate' => $templateCampaigns->avg('unsubscribe_rate'),
                'best_performing_campaign' => [
                    'id' => $templateCampaigns->sortByDesc('open_rate')->first()->id,
                    'name' => $templateCampaigns->sortByDesc('open_rate')->first()->name,
                    'open_rate' => $templateCampaigns->sortByDesc('open_rate')->first()->open_rate,
                ],
                'recent_campaigns' => $templateCampaigns->sortByDesc('created_at')->take(3)->map(function ($campaign) {
                    return [
                        'id' => $campaign->id,
                        'name' => $campaign->name,
                        'sent_at' => $campaign->sent_at,
                        'open_rate' => $campaign->open_rate,
                        'click_rate' => $campaign->click_rate,
                        'unsubscribe_rate' => $campaign->unsubscribe_rate,
                    ];
                })->values(),
            ];
        }

        // Sort by performance (open rate descending)
        usort($templateStats, function ($a, $b) {
            return $b['open_rate'] <=> $a['open_rate'];
        });

        return $templateStats;
    }

    protected function getEngagementSummaryData($campaigns): array
    {
        $engagementData = [
            'delivery' => [
                'email_campaign' => 0,
                'workflow' => 0,
                'bulk_action' => 0,
            ],
            'opened' => [
                'email_campaign' => 0,
                'workflow' => 0,
                'bulk_action' => 0,
            ],
            'clicked' => [
                'email_campaign' => 0,
                'workflow' => 0,
                'bulk_action' => 0,
            ],
            'ordered' => [
                'email_campaign' => 0,
                'workflow' => 0,
                'bulk_action' => 0,
            ]
        ];

        foreach ($campaigns as $campaign) {
            $type = $campaign->type;
            $engagementData['delivery'][$type] += $campaign->delivered_count;
            $engagementData['opened'][$type] += $campaign->opened_count;
            $engagementData['clicked'][$type] += $campaign->clicked_count;
        }

        // Calculate percentages for cumulative data
        $totalDelivered = array_sum($engagementData['delivery']);
        $totalOpened = array_sum($engagementData['opened']);
        $totalClicked = array_sum($engagementData['clicked']);

        $cumulative = [
            'delivery' => $totalDelivered > 0 ? 100 : 0,
            'opened' => $totalDelivered > 0 ? round(($totalOpened / $totalDelivered) * 100, 1) : 0,
            'clicked' => $totalOpened > 0 ? round(($totalClicked / $totalOpened) * 100, 1) : 0,
            'ordered' => $totalClicked > 0 ? round((array_sum($engagementData['ordered']) / $totalClicked) * 100, 1) : 0,
        ];

        return [
            'engagement_data' => $engagementData,
            'cumulative' => $cumulative
        ];
    }

    protected function getPerformanceAnalysisData($campaigns): array
    {
        $metrics = [
            'email_delivered' => [
                'count' => $campaigns->sum('delivered_count'),
                'percentage' => 0,
                'total_opened' => $campaigns->sum('opened_count'),
                'total_delivery' => $campaigns->sum('delivered_count'),
            ],
            'bounced' => [
                'count' => $campaigns->sum('bounced_count')
            ],
            'unsubscribed' => [
                'count' => $campaigns->sum(function ($campaign) {
                    return $campaign->recipients()->where('status', 'unsubscribed')->count();
                })
            ],
            'spam_complaints' => [
                'count' => $campaigns->sum(function ($campaign) {
                    return $campaign->recipients()->where('status', 'complained')->count();
                })
            ]
        ];

        // Calculate percentage for email delivered
        if ($metrics['email_delivered']['total_opened'] > 0) {
            $metrics['email_delivered']['percentage'] = round(
                ($metrics['email_delivered']['total_delivery'] / $metrics['email_delivered']['total_opened']) * 100,
                2
            );
        }

        return $metrics;
    }
}

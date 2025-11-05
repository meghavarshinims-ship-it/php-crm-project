<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AuditResource;
use App\Http\Resources\DashboardAuditResource;
use App\Models\Tenant\CalendarAppointment;
use App\Models\Tenant\Contact;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\MessageLog;
use App\Models\Tenant\Opportunity;
use Illuminate\Http\Request;
use OwenIt\Auditing\Models\Audit;
use App\Models\Tenant\EmailSequencesScheduled;

class AuditsController extends Controller
{
    public function getContactAuditLogs(Request $request, Contact $contact)
    {
        $user = $request->user();
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $auditLogs = Audit::with(['auditable'])
            ->where("contact_id", $contact->id)
            ->where("user_id", $user->id)
            ->where("user_type", get_class($user))
            ->where(function ($query) {
                $query->whereRaw("JSON_LENGTH(old_values) > 0")
                    ->orWhereRaw("JSON_LENGTH(new_values) > 0");
            })
            ->latest("id")
            ->paginate($limit);
        $auditsArray = AuditResource::collection($auditLogs)->response()->getData(true);
        $auditData = $auditsArray['data'] ?? $auditsArray ?? [];
        $contactCreatedData = $this->Contact_created($auditLogs);
        foreach ($auditData as &$audit) {
            if (
                isset($audit['title']) &&
                strtolower(trim($audit['title'])) === 'contact created' &&
                !empty($contactCreatedData)
            ) {
                $audit['contact_created'] = $contactCreatedData[0];
            }
        }
        return apiResponse(200, "Activities retrieved successfully", [
            'audits' => array_values($auditData),
        ]);
    }
    private function Contact_created(&$auditLogs)
    {
        foreach ($auditLogs as $key => $audit) {
            if ($audit->event == 'created' && $audit->auditable_type == Contact::class) {

                $emailsScheduled = EmailSequencesScheduled::with([
                    'steps' => function ($q) {
                        $q->orderBy('updated_at', 'desc')->limit(1);
                    }
                ])
                    ->where('module_type', 'Contact')
                    ->where('module_id', $audit->auditable_id)
                    ->get();

                $result = $emailsScheduled->map(function ($item) {
                    $step = $item->steps->first();

                    return [
                        'trigger_for'        => $item->trigger_for,
                        'module_type'        => $item->module_type,
                        'email_sent'         => $step?->email_sent,
                        'execution_datetime' => $step?->execution_datetime,
                        'date_time' => $item->updated_at
                            ? refactorDateTimezone($item->updated_at, 'M j, Y')
                            : null,
                        'time' => $item->updated_at
                            ? refactorDateTimezone($item->updated_at, 'g:i A')
                            : null,
                    ];
                });
            }
        }

        return $result ?? [];
    }

    public function getAuditLogs(Request $request)
    {
        $user = $request->user();

        // Base query builder
        $baseQuery = Audit::with(['auditable'])
            ->where("user_id", $user->id)
            ->where("user_type", get_class($user))
            ->where(function ($q) {
                $q->whereNotNull('old_values')->where('old_values', '!=', '[]')
                    ->orWhere(function ($q2) {
                        $q2->whereNotNull('new_values')->where('new_values', '!=', '[]');
                    });
            });

        // 1 from each model
        $contact     = (clone $baseQuery)->where("auditable_type", Contact::class)
            ->whereIn('event', ['created', 'updated'])
            ->latest("id")->first();

        $emailLog    = (clone $baseQuery)->where("auditable_type", EmailLog::class)
            ->whereIn('event', ['created'])
            ->latest("id")->first();

        $opportunity = (clone $baseQuery)->where("auditable_type", Opportunity::class)
            ->whereIn('event', ['created', 'updated'])
            ->latest("id")->first();

        $messageLog  = (clone $baseQuery)->where("auditable_type", MessageLog::class)
            ->whereIn('event', ['created', 'updated'])
            ->latest("id")->first();

        // Collect first 4
        $audits = collect([$contact, $emailLog, $opportunity, $messageLog])
            ->filter()
            ->unique('id');

        $allowedModels = [
            Contact::class,
            EmailLog::class,
            Opportunity::class,
            MessageLog::class,
        ];

        // Now get the latest ANY but not already in the 4
        $latestAny = (clone $baseQuery)
            ->whereNotIn('id', $audits->pluck('id')) // exclude already picked
            ->whereIn('auditable_type', $allowedModels)
            ->where(function ($q) {
                $q->whereNotNull('old_values')->where('old_values', '!=', '[]')
                    ->orWhere(function ($q2) {
                        $q2->whereNotNull('new_values')->where('new_values', '!=', '[]');
                    });
            })
            ->latest("id")
            ->first();

        if ($latestAny) {
            $audits->push($latestAny);
        }

        // Sort all by latest
        $audits = $audits->sortByDesc('id')->values();

        $audits = DashboardAuditResource::collection($audits);

        return apiResponse(200, "Activities retrieved successfully", $audits);
    }
}

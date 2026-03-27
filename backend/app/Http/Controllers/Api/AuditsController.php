<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AuditResource;
use App\Http\Resources\DashboardAuditResource;
use App\Models\Tenant\CalendarAppointment;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Task;
use App\Models\Tenant\Note;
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
        $lang = $request->get('lang', 'en');

                $request->merge([
                        'translation' => true,
                        'lang' => $lang,
                    ]);

        $auditLogs = Audit::with(['auditable'])
            ->where("contact_id", $contact->id)
            ->where("user_id", $user->id)
            ->where("user_type", get_class($user))
            ->where(function ($query) {
                $query->whereRaw("JSON_LENGTH(old_values) > 0")
                    ->orWhereRaw("JSON_LENGTH(new_values) > 0");
            })
            ->latest("id")
            ->get()
            ->filter(function ($audit) {
                return trim((string) getDashboardAuditTitle($audit)) !== '';
            })
            ->take($limit);

        $audits = AuditResource::collection($auditLogs);

        // Deduplicate audits that have the same title and time (to avoid UI redundancy)
        $audits = collect($audits->toArray($request))->unique(function ($item) {
            return ($item['title'] ?? '') . ($item['date_time'] ?? '') . ($item['time'] ?? '');
        })->values();

        return apiResponse(200, "Activities retrieved successfully", $audits);
    }


    public function getAuditLogs(Request $request)
    {
        $user = $request->user();
        $lang = $request->get('lang', 'en');

                $request->merge([
                        'translation' => true,
                        'lang' => $lang,
                    ]);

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

        // Keep old model-wise selection, but keep 2 latest contact rows
        $contactAudits = (clone $baseQuery)->where("auditable_type", Contact::class)
            ->whereIn('event', ['created', 'updated'])
            ->latest("id")->limit(2)->get();
        $task     = (clone $baseQuery)->where("auditable_type", Task::class)
            ->whereIn('event', ['created', 'deleted'])
            ->latest("id")->first();
        $note  = (clone $baseQuery)->where("auditable_type", Note::class)
            ->whereIn('event', ['created', 'deleted'])
            ->latest("id")->first();
        $calendarappointment  = (clone $baseQuery)->where("auditable_type", CalendarAppointment::class)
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

        // Collect selected model entries
        $audits = collect()
            ->merge($contactAudits)
            ->merge([$emailLog, $opportunity, $messageLog, $task, $note, $calendarappointment])
            ->filter()
            ->unique('id');

        $allowedModels = [
            Contact::class,
            EmailLog::class,
            Opportunity::class,
            MessageLog::class,
            Task::class,
            Note::class,
            CalendarAppointment::class
        ];

        // Fill with latest records from allowed models
        $latestAny = (clone $baseQuery)
            ->whereNotIn('id', $audits->pluck('id')->all())
            ->whereIn('auditable_type', $allowedModels)
            ->where(function ($q) {
                $q->whereNotNull('old_values')->where('old_values', '!=', '[]')
                    ->orWhere(function ($q2) {
                        $q2->whereNotNull('new_values')->where('new_values', '!=', '[]');
                    });
            })
            ->latest("id")
            ->limit(5)
            ->get();

        if ($latestAny->isNotEmpty()) {
            $audits = $audits->merge($latestAny);
        }

        // Sort, remove empty titles, and return top 5 for dashboard card
        $audits = $audits
            ->unique('id')
            ->sortByDesc('id')
            ->filter(function ($audit) {
                return trim((string) getDashboardAuditTitle($audit)) !== '';
            })
            ->take(5)
            ->values();

        $audits = DashboardAuditResource::collection($audits);
        
        return apiResponse(200, "Activities retrieved successfully", $audits);
    }
}

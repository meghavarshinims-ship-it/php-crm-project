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
            ->latest("id")
            ->paginate($limit);

        $audits = AuditResource::collection($auditLogs);

        return apiResponse(200, "Activities retrieved successfully", $audits);
    }

    public function getAuditLogs(Request $request)
    {
        $user = $request->user();

        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $auditLogs = Audit::with(['auditable'])
            ->where("user_id", $user->id)
            ->where("user_type", get_class($user))
            ->where(function ($query) {
                $query->orWhere(function ($sub) {
                    $sub->where('auditable_type', Contact::class)
                        ->whereIn('event', ['created', 'updated']);
                });

                $query->orWhere(function ($sub) {
                    $sub->where('auditable_type', Opportunity::class)
                        ->whereIn('event', ['created', 'updated']);
                });

                // $query->orWhere(function ($sub) {
                //     $sub->where('auditable_type', CalendarAppointment::class)
                //         ->whereIn('event', ['created']);
                // });

                $query->orWhere(function ($sub) {
                    $sub->where('auditable_type', EmailLog::class)
                        ->whereIn('event', ['created']);
                });
                $query->orWhere(function ($sub) {
                    $sub->where('auditable_type', MessageLog::class)
                        ->whereIn('event', ['created', 'updated']);
                });
            })
            ->where(function ($q) {
                $q->whereNotNull('old_values')->where('old_values', '!=', '[]')
                ->orWhere(function ($q2) {
                    $q2->whereNotNull('new_values')->where('new_values', '!=', '[]');
                });
            })
            ->latest("id")
            ->paginate($limit);

        $audits = DashboardAuditResource::collection($auditLogs);

        return apiResponse(200, "Activities retrieved successfully", $audits);
    }
}

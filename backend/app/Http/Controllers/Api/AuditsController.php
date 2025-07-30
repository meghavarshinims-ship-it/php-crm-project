<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AuditResource;
use App\Models\Tenant\Contact;
use Illuminate\Http\Request;
use OwenIt\Auditing\Models\Audit;

class AuditsController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(Request $request, Contact $contact)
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
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AuditResource;
use Illuminate\Http\Request;
use OwenIt\Auditing\Models\Audit;

class AuditsController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(Request $request)
    {
        $user = $request->user();

        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $contactId = $request->get("contact_id");

        $auditLogs = Audit::with(['auditable'])
            ->when($contactId, function ($query, $contactId) {
                $query->where('contact_id', $contactId);
            })
            ->where("user_id", $user->id)
            ->where("user_type", get_class($user))
            ->latest()
            ->paginate($limit);

        $audits = AuditResource::collection($auditLogs);

        return apiResponse(200, "Activities retrieved successfully", $audits);
    }
}

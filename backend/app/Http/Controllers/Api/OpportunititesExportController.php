<?php

namespace App\Http\Controllers\Api;

use App\Exports\OpportunityExport;
use Maatwebsite\Excel\Facades\Excel;
use App\Http\Controllers\Controller;
use App\Http\Requests\ExportContactRequest;
use App\Models\Tenant\Opportunity;
use PDF;
use Illuminate\Http\Request;

class OpportunititesExportController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(ExportContactRequest $request)
    {
        $user = $request->user();
        $roleSlug = $user?->role?->slug;

        $fileName = 'opportunity-' . now()->format('d-m-y-h_i_s');
        $opportunities = Opportunity::with('contact')->applyFilters($request->all())
            ->when($roleSlug == "general_user", function ($query) use ($user) {
                $query->where(function ($q) use ($user) {
                    // 1️⃣ Check if user is the owner
                    $q->where('owner_id', $user->id)
                    // 2️⃣ OR if user is one of the followers
                    ->orWhereHas('followers', function ($followerQuery) use ($user) {
                        $followerQuery->where('follower_id', $user->id);
                    });
                });
            })
            ->latest()
            ->get();
        if($opportunities->isEmpty()) {
            return response()->json([
                'message' => 'No opportunities found',
                'data' => []
            ], 200);
        }    

        if ($request->type == "CSV") {
            return Excel::download(new OpportunityExport(
                $opportunities
            ), "$fileName.csv");
        }

        $formattedOpportunities = $opportunities->map(function ($opportunity) {
            return [
                "contact_name" => $opportunity->contact->first_name,
                "email" => $opportunity->email ?? '-',
                "phone_no" => $opportunity->phone_no ?? '-',
                "opportunity_name" => $opportunity->opportunity_name,
                "stage" => optional($opportunity->opportunityStage)->name ?? '-',
                "status" => optional($opportunity->opportunityStatus)->status ?? '-',
                "owner" => optional($opportunity->owner)->work_email ?? '-',
                "follower" => optional($opportunity->follower)->work_email ?? '-',
                "tags" => $opportunity->tags->pluck('name')->implode(', ') ?: '-',
            ];
        });

        $pdf = PDF::loadView('export-opportunities', ['opportunities' => $formattedOpportunities]);

        return $pdf->download("$fileName.pdf");
    }
}

<?php

namespace App\Http\Controllers\Api\Workspace;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Tenant\Workspace\WorkspaceIntegration as EmailIntegration;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use App\Http\Requests\WorkspaceIntegrationRequest;

class WorkspaceIntegrationController extends Controller
{

    public function saveIntegration(WorkspaceIntegrationRequest $request)
    {

        $integration = EmailIntegration::firstOrNew([
            'email'    => $request->email,
            'provider' => $request->provider,
        ]);
        $integration->client_id     = $request->client_id;
        $integration->client_secret = $request->client_secret;
        $integration->redirect_uri  = $request->redirect_uri;
        $integration->tenant_id     = $request->provider === 'google' ? null : $request->tenant_id;



        $integration->access_token     = $request->access_token ?? null;
        $integration->refresh_token    = $request->refresh_token ?? null;
        $integration->token_expires_at = now()->addSeconds($request->expires_in) ?? null;



        $integration->created_by    = Auth::id();
        $integration->created_ip    = $request->ip();
        $integration->record_status = 1;
        $integration->status        = 1;
        $integration->publish_at    = 1;


        $integration->updated_by = Auth::id();
        $integration->updated_ip = $request->ip();
        $integration->save();

        return response()->json([
            'message' => ucfirst($request->provider) . ' integration saved successfully',
            'data'    => $integration
        ]);
    }
    public function updateIntegration(Request $request, $id)
    {
        $request->validate([
            'client_id'     => 'required|string|max:255',
            'client_secret' => 'required|string|max:255',
            'redirect_uri'  => 'required|url|max:255',
            'tenant_id'     => 'nullable|string|max:255',
            'token_expires_at' => 'nullable|integer|min:1',
        ]);

        $integration = EmailIntegration::where('id', $id)
            ->firstOrFail();
        $integration->client_id     = $request->client_id;
        $integration->client_secret = $request->client_secret;
        $integration->redirect_uri  = $request->redirect_uri;
        if ($integration->provider === 'google') {
            $integration->tenant_id = null;
        } else {
            $integration->tenant_id = $request->tenant_id;
        }
        if ($request->has('token_expires_at')) {
            $integration->token_expires_at = now()->addSeconds($request->token_expires_at);
        }

        $integration->updated_by = Auth::id();
        $integration->updated_ip = $request->ip();

        $integration->save();

        return response()->json([
            'message' => 'Integration updated successfully',
            'data'    => $integration
        ]);
    }

    public function deleteIntegration(Request $request, $id)
    {
        $integration = EmailIntegration::where('id', $id)
            ->firstOrFail();

        // Soft delete fields
        $integration->record_status = 0;
        $integration->status        = 0;
        $integration->deleted_by    = Auth::id();
        $integration->deleted_ip    = $request->ip();
        $integration->deleted_at    = now();

        $integration->save();

        return response()->json([
            'message' => 'Integration deleted successfully'
        ]);
    }
    public function getIntegrations(Request $request)
    {
        $limit = $request->get('limit', 10); // default 10 per page

        $integrations = EmailIntegration::where('record_status', 1) // active only
            ->orderBy('id', 'desc')
            ->paginate($limit);

        return response()->json([
            'success' => true,
            'message' => 'Integration list fetched successfully',
            'data'    => $integrations
        ]);
    }
    public function getIntegration($id)
    {
        $integration = EmailIntegration::where('id', $id)
            ->where('record_status', 1) // active only
            ->first();

        if (!$integration) {
            return response()->json([
                'success' => false,
                'message' => 'No integration found for the specified provider',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Integration fetched successfully',
            'data'    => $integration
        ]);
    }
}

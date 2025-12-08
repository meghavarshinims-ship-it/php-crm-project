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



        $integration->access_token     = $request->access_token ?? '';
        $integration->refresh_token    = $request->refresh_token ?? '';
        $integration->token_expires_at = now()->addSeconds($request->expires_in) ?? '';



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


    public function updateIntegration(Request $request, $provider)
    {
        $request->validate([
            'client_id'     => 'required',
            'client_secret' => 'required',
            'redirect_uri'  => 'required|url',
            'tenant_id'     => 'nullable'
        ]);

        $integration = EmailIntegration::where('email', Auth::user()->email)
            ->where('provider', $provider)
            ->firstOrFail();

        // Update all fields
        $integration->client_id     = $request->client_id;
        $integration->client_secret = $request->client_secret;
        $integration->redirect_uri  = $request->redirect_uri;
        $integration->tenant_id     = $provider === "google" ? null : $request->tenant_id;

        // CRED fields
        $integration->updated_by = Auth::id();
        $integration->updated_ip = $request->ip();

        $integration->save();

        return response()->json(['message' => 'Integration updated', 'data' => $integration]);
    }



    /**
     * DELETE INTEGRATION (Soft delete + CRED)
     */
    public function deleteIntegration($provider, Request $request)
    {
        $integration = EmailIntegration::where('email', Auth::user()->email)
            ->where('provider', $provider)
            ->firstOrFail();

        // Soft delete fields
        $integration->record_status = 0;
        $integration->status        = 0;
        $integration->deleted_by    = Auth::id();
        $integration->deleted_ip    = $request->ip();
        $integration->deleted_at    = now();

        $integration->save();

        return response()->json(['message' => ucfirst($provider) . ' integration deleted']);
    }



    /**
     * GET Integration
     */
    public function getIntegration($provider)
    {
        $integration = EmailIntegration::where('email', Auth::user()->email)
            ->where('provider', $provider)
            ->first();

        return response()->json($integration);
    }
}

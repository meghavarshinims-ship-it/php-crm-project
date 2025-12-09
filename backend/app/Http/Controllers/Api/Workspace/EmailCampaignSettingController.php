<?php

namespace App\Http\Controllers\Api\Workspace;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\Tenant\Workspace\EmailCampaignSetting;
use App\Http\Requests\EmailCampaignSettingRequest;

class EmailCampaignSettingController extends Controller
{

    
    public function saveEmailSettings(EmailCampaignSettingRequest $request)
    {
        $setting = EmailCampaignSetting::firstOrNew([
            'email'    => $request->email,
            'provider' => $request->provider,
        ]);

        $setting->workspace_id        = $request->workspace_id ?? null;
        $setting->mail_mailer         = $request->mail_mailer ?? null;
        $setting->mail_scheme         = $request->mail_scheme ?? null;
        $setting->mail_host           = $request->mail_host ?? null;
        $setting->mail_port           = $request->mail_port ?? null;
        $setting->mail_username       = $request->mail_username ?? null;
        $setting->mail_password       = $request->mail_password ?? null;
        $setting->mail_from_address   = $request->mail_from_address ?? null;
        $setting->mail_from_name      = $request->mail_from_name ?? null;
        $setting->mail_support_address  = $request->mail_support_address ?? null;
        $setting->mail_no_reply_address = $request->mail_no_reply_address ?? null;

        $setting->access_token        = $request->access_token ?? null;
        $setting->refresh_token       = $request->refresh_token ?? null;
        $setting->token_expires_at    = $request->token_expires_at ?? null;
        $setting->scopes              = $request->scopes ?? null;
        $setting->token_id            = $request->token_id ?? null;

        $setting->publish_at          = 1;
        $setting->status              = 1;

        $setting->created_by          = Auth::id();
        $setting->created_ip          = $request->ip();
        $setting->record_status       = 1;

        $setting->updated_by          = Auth::id();
        $setting->updated_ip          = $request->ip();
        $setting->save();

        return response()->json([
            'success' => true,
            'message' => ucfirst($request->provider) . ' mail settings saved successfully',
            'data'    => $setting
        ]);
    }

    public function updateEmailSettings(Request $request, $id)
    {
        $request->validate([
            'mail_mailer'    => 'nullable|string|max:191',
            'mail_scheme'    => 'nullable|string|max:191',
            'mail_host'      => 'nullable|string|max:191',
            'mail_port'      => 'nullable|integer',
            'mail_username'  => 'nullable|string|max:191',
            'mail_password'  => 'nullable|string|max:500',
            'mail_from_address' => 'nullable|email|max:191',
        ]);

        $setting = EmailCampaignSetting::where('id', $id)->firstOrFail();

        $setting->fill($request->all());
        $setting->updated_by = Auth::id();
        $setting->updated_ip = $request->ip();
        $setting->save();

        return response()->json([
            'success' => true,
            'message' => 'Mail settings updated successfully',
            'data'    => $setting
        ]);
    }

    public function deleteEmailSettings(Request $request, $id)
    {
        $setting = EmailCampaignSetting::where('id', $id)->firstOrFail();

        $setting->record_status = 0;
        $setting->status        = 0;
        $setting->deleted_by    = Auth::id();
        $setting->deleted_ip    = $request->ip();
        $setting->deleted_at    = now();
        $setting->save();

        return response()->json([
            'success' => true,
            'message' => 'Mail settings deleted successfully'
        ]);
    }


    public function listEmailSettings(Request $request)
    {
        $limit = $request->get('limit', 10);

        $data = EmailCampaignSetting::where('record_status', 1)
            ->orderBy('id', 'desc')
            ->paginate($limit);

        return response()->json([
            'success' => true,
            'message' => 'Mail settings list fetched successfully',
            'data'    => $data
        ]);
    }


    public function getEmailSettings($id)
    {
        $setting = EmailCampaignSetting::where('id', $id)
            ->where('record_status', 1)
            ->first();

        if (!$setting) {
            return response()->json([
                'success' => false,
                'message' => 'No settings found for this record',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Mail settings fetched successfully',
            'data'    => $setting
        ]);
    }
}

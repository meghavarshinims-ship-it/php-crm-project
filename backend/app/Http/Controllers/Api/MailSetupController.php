<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;

class MailSetupController extends Controller
{
    public function getMailDetails(Request $request)
    {
        $integration = Integration::where('provider', Integration::PROVIDER_SENDGRID)
            ->where('key', 'config')
            ->first();

        if (!$integration) {
            return response()->json([
                'code' => 404,
                'message' => 'Mail configuration not found',
                'data' => null,
            ]);
        }

        return response()->json([
            'code' => 200,
            'message' => 'Mail configuration fetched successfully',
            'data' => json_decode($integration->value, true),
        ]);
    }

    public function updateMailDetails(Request $request)
    {
        $request->validate([
            'MAIL_MAILER'          => 'required|string',
            'MAIL_HOST'            => 'required|string',
            'MAIL_PORT'            => 'required|numeric',
            'MAIL_USERNAME'        => 'required|string',
            'MAIL_PASSWORD'        => 'required|string',
            'MAIL_FROM_ADDRESS'    => 'required|email'
        ]);

        $data = $request->only([
            'MAIL_MAILER',
            'MAIL_SCHEME',
            'MAIL_HOST',
            'MAIL_PORT',
            'MAIL_USERNAME',
            'MAIL_PASSWORD',
            'MAIL_FROM_ADDRESS'
        ]);

        Integration::updateOrCreate(
            [
                'provider' => Integration::PROVIDER_SENDGRID,
                'key'      => 'config',
            ],
            [
                'value'        => json_encode($data),
                'connected_at' => now(),
            ]
        );

        return response()->json([
            'code' => 200,
            'message' => 'Mail configuration updated successfully',
        ]);
    }

    public function removeMailDetails()
    {
        $integration = Integration::where('provider', Integration::PROVIDER_SENDGRID)
            ->where('key', 'config')
            ->first();

        if ($integration) {
            $integration->delete();

            return response()->json([
                'code' => 200,
                'message' => 'Mail configuration removed successfully',
            ]);
        }

        return response()->json([
            'code' => 404,
            'message' => 'Mail configuration not found',
        ]);
    }
}

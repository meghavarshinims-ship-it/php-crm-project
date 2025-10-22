<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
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
        // Step 1: Validate user input
        $validated = $request->validate([
            'MAIL_USERNAME'      => 'required|string',
            'MAIL_PASSWORD'      => 'required|string',
            'MAIL_FROM_ADDRESS'  => 'required|email',
        ]);
        
        // Step 2: Force SendGrid configuration manually
        // $data = $request->only([
        //     'MAIL_MAILER',
        //     'MAIL_SCHEME',
        //     'MAIL_HOST',
        //     'MAIL_PORT',
        //     'MAIL_USERNAME',
        //     'MAIL_PASSWORD',
        //     'MAIL_FROM_ADDRESS'
        // ]);
        
        $data = [
            'MAIL_MAILER'       => 'smtp',
            'MAIL_HOST'         => 'smtp.sendgrid.net',
            'MAIL_PORT'         => 587,
            //'MAIL_SCHEME'     => null,
            'MAIL_USERNAME'     => $validated['MAIL_USERNAME'],
            'MAIL_PASSWORD'     => $validated['MAIL_PASSWORD'],
            'MAIL_FROM_ADDRESS' => $validated['MAIL_FROM_ADDRESS'],
        ];
        // $data = $request->only([
        //     'MAIL_MAILER',
        //     'MAIL_SCHEME',
        //     'MAIL_HOST',
        //     'MAIL_PORT',
        //     'MAIL_USERNAME',
        //     'MAIL_PASSWORD',
        //     'MAIL_FROM_ADDRESS'
        // ]);
         Log::error($request);
        // Step 3: Save to DB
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
    
        // Step 4: Respond with clean, confirmed data
        return response()->json([
            'code'    => 200,
            'message' => 'Mail configuration updated successfully',
            'data'    => $data,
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

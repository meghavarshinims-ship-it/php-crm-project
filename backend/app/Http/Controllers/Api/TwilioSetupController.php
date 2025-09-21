<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Company;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;

class TwilioSetupController extends Controller
{
    public function getTwilioDetails(Request $request)
    {
        $integration = Integration::where("provider", Integration::PROVIDER_TWILIO)->first();

        return response()->json([
            "code" => 200,
            "message" => "Twilio details fetched successfully",
            "data" => $integration,
        ]);
    }

    public function updateTwilioDetails(Request $request)
    {
        $request->validate([
            "TWILIO_SID"        => "required|string",
            "TWILIO_TOKEN"      => "required|string",
            "TWILIO_FROM"       => "required|string",
            "TWILIO_API_KEY"    => "required|string",
            "TWILIO_API_SECRET" => "required|string",
            "TWILIO_APP_SID"    => "required|string",
        ]);

        $data = $request->only([
            "TWILIO_SID",
            "TWILIO_TOKEN",
            "TWILIO_FROM",
            "TWILIO_API_KEY",
            "TWILIO_API_SECRET",
            "TWILIO_APP_SID",
        ]);

        Integration::updateOrCreate(
            [
                "provider" => Integration::PROVIDER_TWILIO,
                "key"      => "config",
            ],
            [
                "value"        => json_encode($data), // stored as string
                "connected_at" => now(),
            ]
        );

        $company = Company::first();

        $company->update(["twilio_number" => $request->TWILIO_FROM]);

        $company->masterCompany->update(["twilio_number" => $request->TWILIO_FROM]);

        return response()->json([
            "code" => 200,
            "message" => "Twilio details updated successfully",
        ]);
    }

    public function removeTwilioDetails()
    {
        $company = Company::first();

        $company->update(["twilio_number" => null]);

        $company->masterCompany->update(["twilio_number" => null]);

        $integration = Integration::where("provider", Integration::PROVIDER_TWILIO)
            ->where("key", "config")
            ->first();

        if ($integration) {
            $integration->delete();

            return response()->json([
                "code" => 200,
                "message" => "Twilio details removed successfully",
            ]);
        }

        return response()->json([
            "code" => 404,
            "message" => "Twilio details not found",
        ]);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Request;

class CheckEmailController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(Request $request)
    {
        $request->validate([
            "email" => [
                "required",
                "email:rfc,dns",
            ]
        ]);

        $apiKey = config("services.abstract.key");
        $email = $request->email;

        $response = Http::timeout(10)->get("https://emailvalidation.abstractapi.com/v1/", [
            'api_key' => $apiKey,
            'email'   => $email,
        ]);

        if ($response->successful()) {
            $data = $response->json();

            $isVerified = (
                $data['deliverability'] === 'DELIVERABLE'
                && ($data['is_smtp_valid']['value'] ?? false) === true
                && ($data['is_mx_found']['value'] ?? false) === true
                && ($data['is_disposable_email']['value'] ?? false) === false
            );

            return response()->json([
                'email'      => $data['email'],
                'verified'   => $isVerified,
                'score'      => $data['quality_score'] ?? null,
                'details'    => [
                    'deliverability'   => $data['deliverability'],
                    'is_free'          => $data['is_free_email']['value'] ?? null,
                    'is_disposable'    => $data['is_disposable_email']['value'] ?? null,
                    'is_role'          => $data['is_role_email']['value'] ?? null,
                ]
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'Abstract API returned an error.',
        ], $response->status());
    }
}

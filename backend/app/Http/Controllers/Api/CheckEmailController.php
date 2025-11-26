<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
class CheckEmailController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(Request $request)
    {
        try{
            $request->validate([
                "email" => [
                    "required",
                    "email:rfc,dns",
                ]
            ]);
    
            $apiKey = '935137d27e3043df953e3ce57b28ba2e';
           
           
            $email = $request->email;
    
            $response = Http::timeout(10)->get("https://emailreputation.abstractapi.com/v1/", [
                'api_key' => $apiKey,
                'email'   => $email,
            ]);
    
            if ($response->successful()) {
                $data = $response->json();
                 
                $isVerified = (
                    $data['email_deliverability']['status'] === 'deliverable'
                    && ($data['email_deliverability']['is_format_valid'] ?? false) === true
                    && ($data['email_deliverability']['is_smtp_valid'] ?? false) === true
                     && ($data['email_deliverability']['is_smtp_valid'] ?? false) === true
                    
                );
                Log::error('$data', [
                         $data['email_deliverability']['status'],$data['email_deliverability']['is_format_valid'],$data['email_deliverability']['is_smtp_valid'],$data['email_deliverability']['is_smtp_valid']
                    ]);
                return response()->json([
                    'email'      => $data['email_address'],
                    'verified'   => $isVerified,
                    'score'      => $data['quality_score'] ?? null,
                    'details'    => [
                        'email_deliverability'   => $data['email_deliverability']['status'],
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
        } catch(\Exception $e){
            Log::error('$data', [
                        $e->getMessage()
                    ]);
        //   return response()->json([
        //         'success' => false,
        //         'message' => 'Abstract API returned an error.',
        //     ], $response->status());
        }
    }
}

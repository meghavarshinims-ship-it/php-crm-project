<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Tenant\WebhookLead;
use App\Services\WebhookVerificationService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class LeadWebhookController extends Controller
{
    protected $verificationService;

    public function __construct(WebhookVerificationService $verificationService)
    {
        $this->verificationService = $verificationService;
    }

    public function handle(Request $request, $source)
    {
        Log::info("Webhook received from {$source}", [
            'payload' => $request->all(),
            'headers' => $request->headers->all(),
            'ip' => $request->ip()
        ]);

        // // Verify webhook source
        // if (!$this->verificationService->verify($request, $source)) {
        //     Log::warning("Webhook verification failed for {$source}", [
        //         'ip' => $request->ip()
        //     ]);
        //     return response()->json(['error' => 'Verification failed'], 401);
        // }

        // // Validate based on source
        // $validationRules = $this->getValidationRules($source);
        // $validator = Validator::make($request->all(), $validationRules);

        // if ($validator->fails()) {
        //     Log::warning("Webhook validation failed for {$source}", [
        //         'errors' => $validator->errors()->toArray()
        //     ]);
        //     return response()->json(['error' => 'Invalid data', 'details' => $validator->errors()], 422);
        // }

        try {
            // Store webhook with metadata
            $metadata = [
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'received_at' => now()->toISOString(),
                'headers' => $this->getRelevantHeaders($request)
            ];

            $webhookLead = WebhookLead::create([
                'source' => $source,
                'lead_data' => $request->all(),
                'metadata' => $metadata
            ]);

            Log::info("Webhook stored successfully", [
                'webhook_id' => $webhookLead->id,
                'source' => $source
            ]);

            return response()->json([
                'success' => true, 
                'webhook_id' => $webhookLead->id,
                'message' => 'Webhook received and queued for processing'
            ]);

        } catch (\Exception $e) {
            Log::error("Webhook storage failed for {$source}: " . $e->getMessage(), [
                'exception' => $e,
                'payload' => $request->all()
            ]);

            return response()->json(['error' => 'Storage failed'], 500);
        }
    }

    public function verify(Request $request, $source)
    {
        return $this->verificationService->handleVerification($request, $source);
    }

    private function getValidationRules($source)
    {
        $commonRules = [];

        return match($source) {
            'facebook' => array_merge($commonRules, [
                'object' => 'required|string',
                'entry' => 'required|array'
            ]),
            'google_ads' => array_merge($commonRules, [
                'resourceName' => 'required|string',
                'lead_id' => 'required|string'
            ]),
            'linkedin' => array_merge($commonRules, [
                'subscriptionId' => 'required|string',
                'eventType' => 'required|string'
            ]),
            'hubspot' => array_merge($commonRules, [
                'subscriptionType' => 'required|string',
                'objectId' => 'required|numeric'
            ]),
            'typeform' => array_merge($commonRules, [
                'form_id' => 'required|string',
                'form_response' => 'required|array'
            ]),
            'calendly' => array_merge($commonRules, [
                'event' => 'required|string',
                'payload' => 'required|array'
            ]),
            'zapier', 'make' => array_merge($commonRules, [
                // Minimal validation for automation platforms
            ]),
            default => $commonRules
        };
    }

    private function getRelevantHeaders(Request $request)
    {
        $relevantHeaders = [
            'user-agent',
            'x-forwarded-for',
            'x-real-ip',
            'content-type',
            'origin',
            'referer'
        ];

        $headers = [];
        foreach ($relevantHeaders as $header) {
            if ($request->hasHeader($header)) {
                $headers[$header] = $request->header($header);
            }
        }

        return $headers;
    }
}
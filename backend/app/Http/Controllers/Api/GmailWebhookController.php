<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\EmailReplyService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class GmailWebhookController extends Controller
{
    protected EmailReplyService $emailReplyService;

    public function __construct(EmailReplyService $emailReplyService)
    {
        $this->emailReplyService = $emailReplyService;
    }

    /**
     * Handle Gmail push notifications
     */
    public function handleGmailWebhook(Request $request): JsonResponse
    {
        try {
            $payload = $request->getContent();
            $decodedData = base64_decode($payload);
            $message = json_decode($decodedData, true);

            Log::info('Gmail webhook received', ['payload' => $message]);

            if (isset($message['emailAddress']) && isset($message['historyId'])) {
                $this->emailReplyService->processGmailNotification(
                    $message['emailAddress'],
                    $message['historyId']
                );
            }

            return response()->json(['status' => 'success'], 200);

        } catch (\Exception $e) {
            Log::error('Error processing Gmail webhook', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json(['error' => 'Internal server error'], 500);
        }
    }
}
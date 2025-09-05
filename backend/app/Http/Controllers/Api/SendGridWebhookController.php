<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\EmailReplyService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class SendGridWebhookController extends Controller
{
    protected EmailReplyService $emailReplyService;

    public function __construct(EmailReplyService $emailReplyService)
    {
        $this->emailReplyService = $emailReplyService;
    }

    /**
     * Handle SendGrid inbound parse webhook
     */
    public function handleInboundEmail(Request $request): JsonResponse
    {
        try {
            $data = $request->all();

            Log::info('SendGrid inbound email received', ['data' => $data]);

            $from = $data['from'] ?? '';
            $to = $data['to'] ?? '';
            $subject = $data['subject'] ?? '';
            $text = $data['text'] ?? '';
            $html = $data['html'] ?? '';

            // Extract email address
            preg_match('/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/', $from, $matches);
            $fromEmail = $matches[1] ?? '';

            if (!$fromEmail) {
                return response()->json(['status' => 'success'], 200);
            }

            $this->emailReplyService->processSendGridInboundEmail([
                'from_email' => $fromEmail,
                'from' => $from,
                'to' => $to,
                'subject' => $subject,
                'text' => $text,
                'html' => $html,
                'raw_data' => $data
            ]);

            return response()->json(['status' => 'success'], 200);

        } catch (\Exception $e) {
            Log::error('Error processing SendGrid inbound email', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json(['error' => 'Internal server error'], 500);
        }
    }
}
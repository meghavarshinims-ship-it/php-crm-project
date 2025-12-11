<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\AiLog;
use Illuminate\Validation\ValidationException;

class AiMailController extends Controller
{
    /**
     * --------------------------------------------------------------------
     * 🧠 Get Existing AI Summary + Reply
     * --------------------------------------------------------------------
     * Fetches the latest successful AI-generated response for a given
     * email_log_id. Returns the structured summary + reply JSON.
     */
    public function getAiMailSummary(Request $request)
    {
        try {
            // Step 1 — Validate Input
            $request->validate([
                'email_log_id' => 'required|integer',
            ]);

            $email_log_id = $request->email_log_id;

            // Step 2 — Find related agent/contact from email_logs
            $emailMeta = EmailLog::select('agent_id', 'contact_id')
                ->where('id', $email_log_id)
                ->first();

            if (!$emailMeta) {
                return response()->json([
                    'status' => 404,
                    'message' => "No email record found for email_log_id: $email_log_id",
                ], 404);
            }

            $agent_id = $emailMeta->agent_id;
            $contact_id = $emailMeta->contact_id;

            // Step 3 — Fetch the latest successful AI log
            $aiLog = AiLog::where('agent_id', $agent_id)
                ->where('contact_id', $contact_id)
                ->where('action', 'email_summary_reply')
                ->where('status', 1)
                ->latest()
                ->first();

            if (!$aiLog) {
                return response()->json([
                    'status' => 404,
                    'message' => 'No AI summary or reply found for this conversation.',
                ], 404);
            }

            // Step 4 — Decode the AI JSON safely
            $responseData = json_decode($aiLog->response_text, true);
            if (!is_array($responseData)) {
                return response()->json([
                    'status' => 500,
                    'message' => 'Invalid AI response format found in database.',
                ], 500);
            }

            // Step 5 — Extract structured data
            $summary = $responseData['summary'] ?? [];
            $reply = $responseData['reply'] ?? [];

            $lead_health = $summary['lead_health'] ?? null;
            $health_score = $summary['health_score'] ?? null;
            $executive_summary = $summary['executive_summary'] ?? null;
            $classification = $summary['classification'] ?? null;
            $scenario_name = $summary['scenario_name'] ?? null;
            $action = $summary['action'] ?? null;
            $confidence = $summary['confidence'] ?? null;
            $summary_text = $summary['text'] ?? null;

            $subject = $reply['subject'] ?? null;
            $body = $reply['body'] ?? null;
            $to_recipient = $reply['to_recipient'] ?? null;

            // Step 6 — Build frontend-friendly response
            return response()->json([
                'status' => 200,
                'message' => 'AI summary and reply retrieved successfully.',
                'ai_log_id' => $aiLog->id,
                'model' => $aiLog->model,
                'generated_at' => $aiLog->created_at ? $aiLog->created_at->format('Y-m-d H:i:s') : null,
                'summary' => [
                    'lead_health' => $lead_health,
                    'health_score' => $health_score,
                    'executive_summary' => $executive_summary,
                    'classification' => $classification,
                    'scenario_name' => $scenario_name,
                    'action' => $action,
                    'confidence' => $confidence,
                    'text' => $summary_text,
                    'subject' => $subject,
                    'body' => $body,
                    'to_recipient' => $to_recipient,
                ],
                'cached' => true,
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                'status' => 422,
                'error_type' => 'VALIDATION_ERROR',
                'error_message' => $e->errors(),
            ], 422);

        } catch (\Exception $e) {
            Log::error("AI Mail Summary Fetch Error: " . $e->getMessage());
            return response()->json([
                'status' => 500,
                'error_type' => 'SERVER_ERROR',
                'error_message' => $e->getMessage(),
            ], 500);
        }
    }
}

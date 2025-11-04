<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\EmailLog;
use App\Models\AiLog;

class AiMailController extends Controller
{
   public function emailSummary(Request $request)
{
    $aiLog = null;

    try {
            $request->validate([
                'email_log_id' => 'required|integer',
                'user_id' => 'required|integer',
            ]);

            $email_log_id = $request->email_log_id;
            $user_id = 0;

           $emailMeta = EmailLog::select('agent_id', 'contact_id')
            ->where('id', $email_log_id)
            ->first();

            if (!$emailMeta) {
                throw new \Exception("No email record found for email_log_id: $email_log_id", 404);
            }

            $agent_id = $emailMeta->agent_id;
            $contact_id = $emailMeta->contact_id;

            if (!$agent_id || !$contact_id) {
                throw new \Exception("Email record missing agent_id or contact_id for email_log_id: $email_log_id", 422);
            }

            $existingLog = AiLog::where('action', 'email_summary')
                ->where('user_id', $user_id)
                ->where('agent_id', $agent_id)
                ->where('contact_id', $contact_id)
                ->where('status', 1)
                ->latest()
                ->first();

            if ($existingLog) {
                return response()->json([
                    'status' => 200,
                    'message' => 'AI summary loaded from cache (no new cost)',
                    'ai_log_id' => $existingLog->id,
                    'summary' => json_decode($existingLog->response_text, true),
                    'tokens_used' => $existingLog->total_token_use,
                    'cached' => true,
                ]);
            }

            $aiLog = AiLog::create([
                'action' => 'email_summary',
                'request_text' => json_encode($request->all()),
                'status' => 0,
                'model' => 'gpt-4.1-nano',
                'user_id' => $user_id,
                'agent_id' => $agent_id,
                'contact_id' => $contact_id,
            ]);

            $emails = EmailLog::where('agent_id', $agent_id)
                ->where('contact_id', $contact_id)
                ->orderBy('id', 'asc')
                ->get(['to_email', 'subject', 'status', 'body']);

            if ($emails->isEmpty()) {
                throw new \Exception("No email conversation found for agent_id: $agent_id, contact_id: $contact_id", 404);
            }

            $conversationText = "";
            foreach ($emails as $mail) {
                $conversationText .= "To: {$mail->to_email}\nSubject: {$mail->subject}\nStatus: {$mail->status}\nBody: {$mail->body}\n\n";
            }

           $prompt = "
            You are an expert CRM AI assistant trained to analyze professional email conversations between sales representatives and leads.

            Your task:
            - Carefully read and interpret the entire email conversation provided below.
            - Understand tone, intent, progress, and engagement from both sides.
            - Then generate two outputs — strictly in JSON format.

            STRICT INSTRUCTIONS:
            - Return output in **valid JSON only** (no text, markdown, or explanation).
            - Every key must always exist.
            - Keep tone professional, confident, and solution-oriented.
            - Write clearly and concisely.

            Required JSON format:
            {
                \"lead_health\": \"<2 words describing the lead’s current status>\",
                \"health_source\": <numeric score from 1 to 10>,
                \"executive_summary\": \"<8–10 line professional summary of the conversation, including what has happened so far, what stage the discussion is in, and what next actions or suggestions should be taken to move forward>\"
            }

            Guidelines:
            - **lead_health:** Analyze the full email thread. Summarize the lead’s health in 2 words. It should reflect the relationship and tone seen in the emails.
            - **health_source (1–10):** Assign a numeric score based on engagement strength, tone, and recency of interaction.
                - 1–3 → Cold or non-responsive leads.
                - 4–6 → Warm or somewhat engaged leads.
                - 7–8 → Interested or active discussion leads.
                - 9–10 → Highly engaged or closing-stage leads.
            - **executive_summary:** Write a detailed paragraph-style summary covering:
                1. The context and purpose of the conversation.
                2. Key points or concerns from both sides.
                3. Lead’s tone and level of interest.
                4. Your assessment of the situation.
                5. Clear next-step suggestions or actions.

            The response must be strictly formatted as JSON with no extra text before or after.

            Conversation:
            $conversationText
            ";


            $apiKey = env('OPENAI_API_KEY');
            if (!$apiKey) {
                throw new \Exception("OpenAI API key missing in .env file", 500);
            }

            $payload = [
                "model" => "gpt-4.1-nano",
                "messages" => [["role" => "user", "content" => $prompt]],
                "temperature" => 0,
            ];

            $ch = curl_init();
            curl_setopt($ch, CURLOPT_URL, "https://api.openai.com/v1/chat/completions");
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                "Authorization: Bearer $apiKey",
                "Content-Type: application/json",
            ]);
            curl_setopt($ch, CURLOPT_POST, true);
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
            curl_setopt($ch, CURLOPT_TIMEOUT, 90);
            curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
            curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);

            $response = curl_exec($ch);
            if (curl_errno($ch)) {
                throw new \Exception("OpenAI cURL Error: " . curl_error($ch), 500);
            }
            curl_close($ch);

            $responseData = json_decode($response, true);
            if (!$responseData || !isset($responseData['choices'][0]['message']['content'])) {
                throw new \Exception("Invalid or incomplete response from OpenAI API: " . $response, 500);
            }

            $content = trim($responseData['choices'][0]['message']['content']);
            $usage = $responseData['usage']['total_tokens'] ?? 0;

    
            $jsonDecoded = json_decode($content, true);

            if (json_last_error() !== JSON_ERROR_NONE) {
                if (preg_match('/\{(?:[^{}]|(?R))*\}/s', $content, $matches)) {
                    $jsonDecoded = json_decode($matches[0], true);
                }
            }

            if (json_last_error() !== JSON_ERROR_NONE || !is_array($jsonDecoded)) {
                $aiLog->update([
                    'status' => 2,
                    'response_text' => "Invalid JSON Response: " . $content,
                ]);
                throw new \Exception("AI returned invalid JSON. Raw content saved for debugging.", 500);
            }

   
            $aiLog->update([
                'response_text' => json_encode($jsonDecoded, JSON_PRETTY_PRINT),
                'status' => 1,
                'total_token_use' => $usage,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'AI summary generated successfully',
                'ai_log_id' => $aiLog->id,
                'summary' => $jsonDecoded,
                'tokens_used' => $usage,
                'cached' => false,
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            
            return response()->json([
                'status' => 422,
                'error_type' => 'VALIDATION_ERROR',
                'error_message' => $e->errors(),
            ], 422);

        } catch (\Exception $e) {
            \Log::error("AI Mail Error: " . $e->getMessage());
            if ($aiLog) {
                $aiLog->update([
                    'status' => 2,
                    'response_text' => $e->getMessage(),
                ]);
            }

            $statusCode = in_array($e->getCode(), [404, 422]) ? $e->getCode() : 500;

            return response()->json([
                'status' => $statusCode,
                'error_type' => match ($statusCode) {
                    404 => 'DATA_NOT_FOUND',
                    422 => 'BAD_INPUT',
                    default => 'OPENAI_ERROR',
                },
                'error_message' => $e->getMessage(),
                'ai_log_id' => $aiLog->id ?? null,
            ], $statusCode);
        }
    }


   public function generateReply(Request $request)
{
    $aiLog = null;
    $agent_id = $request->agent_id ?? null;
    $contact_id = $request->contact_id ?? null;
    $user_id = $request->user_id ?? null;

    try {
        // ✅ Validate Input
        $request->validate([
            'agent_id' => 'required|integer',
            'contact_id' => 'required|integer',
            'user_id' => 'required|integer',
        ]);

        // ✅ Check Cache (avoid duplicate cost)
        $existingLog = AiLog::where('action', 'email_reply')
            ->where('user_id', $user_id)
            ->where('agent_id', $agent_id)
            ->where('contact_id', $contact_id)
            ->where('status', 1)
            ->latest()
            ->first();

        if ($existingLog) {
            return response()->json([
                'status' => 200,
                'message' => 'AI reply loaded from cache (no new cost)',
                'ai_log_id' => $existingLog->id,
                'reply_message' => json_decode($existingLog->response_text, true)['reply_message'] ?? '',
                'tokens_used' => $existingLog->total_token_use,
                'cached' => true
            ]);
        }

        // ✅ Insert new pending log
        $aiLog = AiLog::create([
            'action' => 'email_reply',
            'request_text' => json_encode($request->all()),
            'status' => 0,
            'model' => 'gpt-4.1-nano',
            'user_id' => $user_id,
            'agent_id' => $agent_id,
            'contact_id' => $contact_id,
        ]);

        // ✅ Fetch email conversation
        $emails = DB::connection('mysql')
            ->table('email_logs')
            ->where('agent_id', $agent_id)
            ->where('contact_id', $contact_id)
            ->orderBy('id', 'asc')
            ->get(['to_email', 'subject', 'status', 'body']);

        if ($emails->isEmpty()) {
            throw new \Exception("No email conversation found for agent_id: $agent_id, contact_id: $contact_id", 404);
        }

        $conversationText = "";
        foreach ($emails as $mail) {
            $conversationText .= "To: {$mail->to_email}\nSubject: {$mail->subject}\nStatus: {$mail->status}\nBody: {$mail->body}\n\n";
        }

        // ✅ AI Prompt for Reply
        $prompt = <<<EOT
        You are an elite business sales strategist and negotiation AI with expert-level skills in persuasive communication, client psychology, and conversion optimization.

        Your goal is to generate a powerful email reply based on the conversation below that moves the client closer to closing the deal.

        STRICT OUTPUT RULES:
        - Output MUST be ONLY valid JSON.
        - No markdown, no code blocks, no explanation outside JSON.

        REQUIRED JSON FORMAT:
        {
        "subject": "A powerful, personalized subject line optimized for response and deal progression",
        "body": "A persuasive, professional email body that addresses the client's expectations, builds trust, and moves them toward a clear next step",
        "to_recipient": "A clear description of the intended recipient based on conversation tone, mindset, and objectives (not an email address, but strategic context)"
        }

        GUIDELINES FOR 'to_recipient':
        - Analyze the conversation tone, objections, desires, urgency, and ask yourself: WHO is this reply psychologically targeting?
        - Describe their decision-making state (e.g., 'Client seeking reassurance on ROI', 'Decision-maker expecting proposal confirmation')

        EMAIL BODY QUALITY RULES:
        - Begin with acknowledgment
        - Reinforce client’s intent or expectation
        - Present benefits and strategic advantage
        - Remove friction or objections
        - End with strong CTA that moves toward closing

        Conversation:
        $conversationText
        EOT;


        // ✅ OpenAI Call
        $apiKey = env('OPENAI_API_KEY');
        if (!$apiKey) throw new \Exception("OpenAI API Key missing in .env", 500);

        $payload = [
            "model" => "gpt-4.1-nano",
            "messages" => [["role" => "user", "content" => $prompt]],
            "temperature" => 0.7 // slightly more creative for reply
        ];

        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, "https://api.openai.com/v1/chat/completions");
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            "Authorization: Bearer $apiKey",
            "Content-Type: application/json"
        ]);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
        curl_setopt($ch, CURLOPT_TIMEOUT, 60);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);

        $response = curl_exec($ch);
        if (curl_errno($ch)) {
            throw new \Exception("OpenAI cURL Error: " . curl_error($ch), 500);
        }
        curl_close($ch);

        $responseData = json_decode($response, true);
        if (!isset($responseData['choices'][0]['message']['content'])) {
            throw new \Exception("Invalid response from OpenAI", 500);
        }

        $content = $responseData['choices'][0]['message']['content'];
        $usage = $responseData['usage']['total_tokens'] ?? 0;

        // ✅ Extract JSON safely
        $jsonDecoded = json_decode($content, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            if (preg_match('/\{(?:[^{}]|(?R))*\}/s', $content, $matches)) {
                $jsonDecoded = json_decode($matches[0], true);
            }
        }

        if (json_last_error() !== JSON_ERROR_NONE || !is_array($jsonDecoded)) {
            $aiLog->update([
                'status' => 2,
                'response_text' => "Invalid JSON Response: " . $content
            ]);
            throw new \Exception("AI did not return valid JSON.", 500);
        }

        // ✅ Save success
        $aiLog->update([
            'response_text' => json_encode($jsonDecoded, JSON_PRETTY_PRINT),
            'status' => 1,
            'total_token_use' => $usage,
        ]);

        return response()->json([
            'status' => 200,
            'message' => 'AI reply generated successfully',
            'ai_log_id' => $aiLog->id,
            'reply_message' => json_encode($jsonDecoded, JSON_PRETTY_PRINT) ?? '',
            'tokens_used' => $usage,
            'cached' => false
        ]);

    } catch (\Exception $e) {
        if ($aiLog) {
            $aiLog->update([
                'status' => 2,
                'response_text' => $e->getMessage()
            ]);
        }

        $statusCode = $e->getCode() == 404 ? 404 : 500;

        return response()->json([
            'status' => $statusCode,
            'error_type' => $statusCode == 500 ? 'OPENAI_ERROR' : 'LOGIC_ERROR',
            'error_message' => $e->getMessage(),
            'ai_log_id' => $aiLog->id ?? null
        ], $statusCode);
    }
}

}

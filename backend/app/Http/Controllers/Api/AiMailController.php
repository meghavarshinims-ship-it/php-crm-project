<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use App\Models\AiLog;

class AiMailController extends Controller
{
    public function emailSummary(Request $request)
    {
        $aiLog = null;
        $agent_id = $request->agent_id;
        $contact_id = $request->contact_id;
        $user_id = $request->user_id;

        try {
            // ✅ Step 1: Validate Input
            $request->validate([
                'agent_id' => 'required|integer',
                'contact_id' => 'required|integer',
                'user_id' => 'required|integer',
            ]);

            // ✅ Step 2: Check for existing AI summary to avoid duplicate cost
            $existingLog = AiLog::where('action', 'email_summary')
                ->where('user_id', $user_id)
                ->where('agent_id', $agent_id)
                ->where('contact_id', $contact_id)
                ->where('status', 1)  // Only completed entries
                ->latest()
                ->first();

            if ($existingLog) {
                return response()->json([
                    'status' => 200,
                    'message' => 'AI summary loaded from cache (no new cost)',
                    'ai_log_id' => $existingLog->id,
                    'summary' => json_decode($existingLog->response_text, true),
                    'tokens_used' => $existingLog->total_token_use,
                    'cached' => true
                ]);
            }

            // ✅ Step 3: Insert new pending record in ai_logs
            $aiLog = AiLog::create([
                'action' => 'email_summary',
                'request_text' => json_encode($request->all()),
                'status' => 0,
                'model' => 'gpt-4.1-nano',
                'user_id' => $user_id,
                'agent_id' => $agent_id,
                'contact_id' => $contact_id,
            ]);


            // ✅ Step 4: Fetch Email Conversation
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

            // ✅ Step 5: AI Prompt
            $prompt = "
            You are an expert CRM AI. Analyze this email conversation.

            VERY IMPORTANT:
            - Return output in **STRICT JSON ONLY**
            - Do NOT include any text before or after the JSON.
            - Do NOT use markdown, explanations, comments, or code blocks.

            Required JSON format (all keys must exist):
            {
            \"client_overview\": \"\",
            \"conversion_probability\": \"High/Medium/Low\",
            \"lead_health\": \"Excellent/Good/Risk/Lost\",
            \"executive_summary\": \"10-line professional summary\"
            }

            Conversation:
            $conversationText
            ";


            // ✅ Step 6: OpenAI API Call
            $apiKey = env('OPENAI_API_KEY');
            if (!$apiKey) throw new \Exception("OpenAI API Key missing in .env", 500);

            $payload = [
                "model" => "gpt-4.1-nano",
                "messages" => [["role" => "user", "content" => $prompt]],
                "temperature" => 0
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
                throw new \Exception("Invalid response from OpenAI: " . $response, 500);
            }

            $content = $responseData['choices'][0]['message']['content'];
            $usage = $responseData['usage']['total_tokens'] ?? 0;

            // ✅ Extract JSON safely
           // ✅ Try direct decode first
            $jsonDecoded = json_decode($content, true);

            // ✅ If direct decode fails, try to extract JSON substring using regex
            if (json_last_error() !== JSON_ERROR_NONE) {
                if (preg_match('/\{(?:[^{}]|(?R))*\}/s', $content, $matches)) {
                    $jsonDecoded = json_decode($matches[0], true);
                }
            }

            // ✅ Final validation
            if (json_last_error() !== JSON_ERROR_NONE || !is_array($jsonDecoded)) {
                // Save raw AI response for debugging
                $aiLog->update([
                    'status' => 2,
                    'response_text' => "Invalid JSON Response: " . $content
                ]);

                throw new \Exception("AI did not return valid JSON. Raw content saved.", 500);
            }

            // ✅ Step 7: Save success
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
                'cached' => false
            ]);

        } catch (\Exception $e) {
            if ($aiLog) {
                $aiLog->update([
                    'status' => 2,
                    'response_text' => $e->getMessage(),
                ]);
            }

            $statusCode = $e->getCode() == 404 ? 404 : 500;

            return response()->json([
                'status' => $statusCode,
                'error_type' => $statusCode == 500 ? 'OPENAI_ERROR' : 'LOGIC_ERROR',
                'error_message' => $e->getMessage(),
                'ai_log_id' => $aiLog->id ?? null,
                'agent_id' => $agent_id,
                'contact_id' => $contact_id,
                'user_id' => $user_id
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
        $prompt = "
You are an expert sales AI. Based on the conversation below, generate a professional and highly persuasive email reply
that is focused on closing the deal or moving the lead forward.

STRICT RULES:
- Return ONLY valid JSON.
- No explanations, no markdown, no extra text.

Required JSON format:
{
  \"reply_message\": \"Your generated email response here\"
}

Conversation:
$conversationText
        ";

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
            'reply_message' => $jsonDecoded['reply_message'] ?? '',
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

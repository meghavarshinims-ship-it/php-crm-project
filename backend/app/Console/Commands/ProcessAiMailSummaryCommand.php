<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use App\Models\Company;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\AiLog;
use App\Models\Tenant\Integration;

class ProcessAiMailSummaryCommand extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'process:ai-mail-summary';

    /**
     * The console command description.
     */
    protected $description = 'Generate AI Mail Summaries and Replies for all tenant email_logs';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info("🚀 Starting AI Mail Summary Cron...");

        $companies = Company::where('status', 1)->get(['id', 'name', 'database_name']);

        if ($companies->isEmpty()) {
            $this->warn('⚠️ No active tenants found.');
            return Command::SUCCESS;
        }

        foreach ($companies as $company) {
            $tenantDb = $company->database_name;
            $this->line("🏢 Connecting to tenant: {$company->name} ({$tenantDb})");

            try {
                // ----------------------------------------------------------
                // STEP 1: Switch tenant DB connection (like your import cron)
                // ----------------------------------------------------------
                Config::set('database.connections.tenant.database', $tenantDb);
                DB::purge('tenant');
                DB::reconnect('tenant');

                $connected = DB::connection('tenant')->getDatabaseName();
                if (!$connected) {
                    throw new \Exception("Cannot connect to DB: {$tenantDb}");
                }

                $this->info("✅ Connected to tenant DB: {$connected}");

                // ----------------------------------------------------------
                // STEP 2: Execute AI Summary Logic
                // ----------------------------------------------------------
                $this->processTenantEmails();

                DB::disconnect('tenant');
                DB::purge('tenant');
                $this->line("🧹 Disconnected from {$tenantDb}");
                $this->line(str_repeat('-', 60));

            } catch (\Throwable $e) {
                Log::error("❌ Tenant [{$tenantDb}] Error: " . $e->getMessage());
                $this->error("❌ Error processing tenant [{$tenantDb}]: " . $e->getMessage());
                DB::disconnect('tenant');
                DB::purge('tenant');
            }
        }

        $this->info("🎉 All tenant AI Mail Summary jobs completed successfully!");
        return Command::SUCCESS;
    }

    /**
     * Process all pending emails in the tenant DB.
     */
    private function processTenantEmails()
    {
        $integration = $this->getActiveIntegration();
        $provider = $integration['provider'];
        $model = $integration['model'];
        $apiKey = $integration['api_key'];


        $processed = 0;
        $blocked = 0;
        $errors = 0;

        $pendingPairs = EmailLog::where('ai_status', 0)
            ->select('agent_id', 'contact_id')
            ->groupBy('agent_id', 'contact_id')
            ->limit(5)
            ->get();

        if ($pendingPairs->isEmpty()) {
            $this->info("No pending email conversations found.");
            return;
        }

        foreach ($pendingPairs as $pair) {
            $agent_id = $pair->agent_id;
            $contact_id = $pair->contact_id;

            DB::beginTransaction();
            try {
                $emails = EmailLog::where('agent_id', $agent_id)
                    ->where('contact_id', $contact_id)
                    ->orderBy('id', 'asc')
                    ->get(['id', 'to_email', 'subject', 'status', 'body']);

                if ($emails->isEmpty()) {
                    DB::commit();
                    continue;
                }

                // Build conversation text
                $conversationText = "";
                foreach ($emails as $mail) {
                    $conversationText .= "To: {$mail->to_email}\nSubject: {$mail->subject}\nStatus: {$mail->status}\nBody: {$mail->body}\n\n";
                }

                // STEP 1 — Moderation
                $moderation = ['safe' => true];
                if ($provider === 'OpenAI') {
                    $moderation = $this->checkModeration($apiKey, $conversationText);
                }


                if (!$moderation['safe']) {
                    AiLog::create([
                        'action' => 'moderation_block',
                        'request_text' => $conversationText,
                        'response_text' => json_encode($moderation, JSON_PRETTY_PRINT),
                        'status' => 2,
                        'model' => 'omni-moderation-latest',
                        'user_id' => null,
                        'agent_id' => $agent_id,
                        'contact_id' => $contact_id,
                    ]);

                    EmailLog::where('agent_id', $agent_id)
                        ->where('contact_id', $contact_id)
                        ->update(['ai_status' => 2]);

                    DB::commit();
                    $blocked++;
                    continue;
                }

                // STEP 2 — Build AI prompt
                $prompt = "
                You are a professional CRM AI assistant specialized in analyzing sales email conversations and driving license conversions.

                Task:
                - Analyze the conversation below and generate both a concise summary and a professional reply focused on converting leads to licensed customers.

                JSON format:
                {
                \"summary\": {
                    \"lead_health\": \"<choose_from: responded|follow up|meeting scheduled|proposal sent|negotiation|awaiting reply|action required|nurturing|disqualified>\",
                    \"health_score\": <1-10>,
                    \"executive_summary\": \"<8-10 line summary covering: current conversation status, key opportunities for license conversion, identified pain points, recommended next steps, and conversion potential>\"
                },
                \"reply\": {
                    \"subject\": \"<personalized follow-up subject with value proposition>\",
                    \"body\": \"<persuasive email reply that: acknowledges context, addresses pain points, highlights license benefits, includes clear CTA for conversion next step>\",
                    \"to_recipient\": \"<recipient_persona: decision_maker|influencer|end_user|blocker|champion>\"
                }
                }

                Rules:
                - Strictly output valid JSON only (no markdown or commentary)
                - Professional, confident, and solution-oriented tone
                - Focus on moving conversation toward license conversion
                - Acknowledge specific conversation context and pain points
                - Include clear next steps that drive toward licensing
                - Identify and address potential conversion blockers

                Key Analysis Points to Include:
                - License conversion opportunities in the conversation
                - Recipient's role and influence level
                - Pain points that licensing can solve
                - Value propositions to emphasize
                - Clear next action for conversion progression

                Conversation:
                $conversationText
                ";

                // STEP 3 — Call OpenAI
                if ($provider === 'OpenAI') {
                    $response = $this->callOpenAIChat($apiKey, $model, $prompt);
                    $content = $response['choices'][0]['message']['content'] ?? '';
                    $usage = $response['usage']['total_tokens'] ?? 0;
                } else {
                    $response = $this->callGeminiChat($apiKey, $model, $prompt);
                    $content = $response['candidates'][0]['content']['parts'][0]['text'] ?? '';
                    $usage = 0;
                }


                $jsonDecoded = json_decode($content, true);
                if (json_last_error() !== JSON_ERROR_NONE && preg_match('/\{(?:[^{}]|(?R))*\}/s', $content, $matches)) {
                    $jsonDecoded = json_decode($matches[0], true);
                }

                if (!is_array($jsonDecoded) || !isset($jsonDecoded['summary']) || !isset($jsonDecoded['reply'])) {
                    throw new \Exception("Invalid JSON for agent_id: {$agent_id}, contact_id: {$contact_id}");
                }

                // STEP 4 — Save to ai_logs
                AiLog::updateOrCreate(
                    [
                        'action' => 'email_summary_reply',
                        'agent_id' => $agent_id,
                        'contact_id' => $contact_id,
                    ],
                    [
                        'request_text' => $conversationText,
                        'response_text' => json_encode($jsonDecoded, JSON_PRETTY_PRINT),
                        'status' => 1,
                        'model' => $model,
                        'user_id' => null,
                        'total_token_use' => $usage,
                    ]
                );


                EmailLog::where('agent_id', $agent_id)
                    ->where('contact_id', $contact_id)
                    ->update(['ai_status' => 1]);

                DB::commit();
                $processed++;

           } catch (\Exception $e) {
                DB::rollBack();
                $errors++;

                $errorMsg = $e->getMessage();
                Log::error("AI Cron Error (agent_id={$agent_id}, contact_id={$contact_id}): " . $errorMsg);

                EmailLog::where('agent_id', $agent_id)
                    ->where('contact_id', $contact_id)
                    ->update(['ai_status' => 3]);

                // Send SendGrid alert email
                $this->sendErrorAlert(DB::connection('tenant')->getDatabaseName(), $agent_id, $contact_id, $errorMsg);
            }


        }

        $this->info("✅ Processed={$processed}, Blocked={$blocked}, Errors={$errors}");
    }

    /**
     * 🔍 Moderation API check
     */
    private function checkModeration(string $apiKey, string $text): array
    {
        $url = "https://api.openai.com/v1/moderations";
        $payload = [
            'model' => 'omni-moderation-latest',
            'input' => $text,
        ];

        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => $url,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => [
                "Authorization: Bearer $apiKey",
                "Content-Type: application/json",
            ],
            CURLOPT_POSTFIELDS => json_encode($payload),
            CURLOPT_TIMEOUT => 30,
            CURLOPT_SSL_VERIFYPEER => false,
            CURLOPT_SSL_VERIFYHOST => false,

        ]);

        $response = curl_exec($ch);
        if (curl_errno($ch)) {
            throw new \Exception("Moderation API Error: " . curl_error($ch));
        }
        curl_close($ch);

        $result = json_decode($response, true);
        if (!isset($result['results'][0])) {
            throw new \Exception("Invalid Moderation API response: " . $response);
        }

        $data = $result['results'][0];
        $flagged = $data['flagged'] ?? false;
        $categories = $data['categories'] ?? [];
        $safe = !$flagged && count(array_filter($categories)) === 0;

        return [
            'safe' => $safe,
            'flagged' => $flagged,
            'categories' => $categories,
            'category_scores' => $data['category_scores'] ?? [],
            'raw' => $result,
        ];
    }

    /**
     * 🧠 Chat Completion — Generate Summary + Reply
     */
   private function callOpenAIChat(string $apiKey, string $model, string $prompt): array
    {
        $url = "https://api.openai.com/v1/chat/completions";
        $payload = [
            "model" => $model,
            "messages" => [["role" => "user", "content" => $prompt]],
            "temperature" => 0.5,
        ];

        $ch = curl_init();
        curl_setopt_array($ch, [
            CURLOPT_URL => $url,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => [
                "Authorization: Bearer $apiKey",
                "Content-Type: application/json",
            ],
            CURLOPT_POSTFIELDS => json_encode($payload),
            CURLOPT_TIMEOUT => 90,
            CURLOPT_SSL_VERIFYPEER => false,
            CURLOPT_SSL_VERIFYHOST => false,
        ]);

        $response = curl_exec($ch);
        if (curl_errno($ch)) {
            throw new \Exception("OpenAI Chat API Error: " . curl_error($ch));
        }
        curl_close($ch);

        $data = json_decode($response, true);
        if (!isset($data['choices'][0]['message']['content'])) {
            throw new \Exception("Invalid response from OpenAI: " . $response);
        }

        return $data;
    }

/**
 * Call the Gemini (Google Generative Language) API.
 *
 * Supports Gemini-2.5-Flash and future models that use the v1beta endpoint.
 * Requires an API key from https://aistudio.google.com/app/apikey
 */
private function callGeminiChat(string $apiKey, string $model, string $prompt): array
{
    // Google’s current documented endpoint (for Gemini 2.x)
    $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}";

    // Payload matches Google’s example exactly
    $payload = [
        "contents" => [
            [
                "parts" => [
                    ["text" => $prompt]
                ]
            ]
        ]
    ];

    $ch = curl_init();
    curl_setopt_array($ch, [
        CURLOPT_URL => $url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => [
            "x-goog-api-key: {$apiKey}",
            "Content-Type: application/json"
        ],
        CURLOPT_POSTFIELDS => json_encode($payload),
        CURLOPT_TIMEOUT => 90,
        CURLOPT_SSL_VERIFYPEER => false, // safe to disable in local/WAMP
        CURLOPT_SSL_VERIFYHOST => false,
    ]);

    $response = curl_exec($ch);
    if (curl_errno($ch)) {
        $error = curl_error($ch);
        curl_close($ch);
        throw new \Exception("Gemini API cURL Error: {$error}");
    }
    curl_close($ch);

    $data = json_decode($response, true);

    // Handle API-level errors cleanly
    if (isset($data['error'])) {
        throw new \Exception("Gemini API Error: " . $data['error']['message']);
    }

    // Extract the generated text (per docs structure)
    $text = $data['candidates'][0]['content']['parts'][0]['text'] ?? null;
    if (!$text) {
        throw new \Exception("Invalid response from Gemini: " . json_encode($data));
    }

    // Return unified structure similar to OpenAI call
    return [
        'candidates' => [[
            'content' => ['parts' => [['text' => $text]]],
        ]],
        'raw' => $data,
    ];
}
private function getActiveIntegration(): array
{
    // Fetch all AI-related integrations
    $records = Integration::whereIn('provider', ['OpenAI', 'Gemini'])
        ->get(['provider', 'key', 'value'])
        ->groupBy('provider');

    if ($records->isEmpty()) {
        throw new \Exception("No AI integration found. Please connect OpenAI or Gemini.");
    }

    // Prefer OpenAI if both exist
    $provider = $records->has('OpenAI') ? 'OpenAI' : ($records->has('Gemini') ? 'Gemini' : null);
    if (!$provider) {
        throw new \Exception("No valid AI provider found in integrations table.");
    }

    // Pick the first available model–key pair for the chosen provider
    $record = $records[$provider]->first();
    if (!$record) {
        throw new \Exception("Integration record for {$provider} is missing key/value data.");
    }

    $model = $record->key;     // model name (e.g. gpt-4.1-mini)
    $apiKey = $record->value;  // API key

    if (empty($apiKey)) {
        throw new \Exception("Missing API key for {$provider} integration.");
    }

    return [
        'provider' => $provider,
        'model' => $model,
        'api_key' => $apiKey,
    ];
}


/**
 * 📧 Send error alert via SendGrid
 */
/**
 * 📧 Send error alert via SendGrid (.env based)
 */
/**
 * 📧 Send error alert via SendGrid (.env based)
 */
private function sendErrorAlert($tenantDb, $agent_id, $contact_id, $errorMessage)
{
    try {
        // ✅ Apply SendGrid SMTP configuration directly from .env
        \Config::set([
            'mail.mailers.smtp.host' => env('MAIL_HOST', 'smtp.sendgrid.net'),
            'mail.mailers.smtp.port' => env('MAIL_PORT', 587),
            'mail.mailers.smtp.username' => env('MAIL_USERNAME', 'apikey'),
            'mail.mailers.smtp.password' => env('MAIL_PASSWORD'),
            'mail.from.address' => env('MAIL_FROM_ADDRESS', 'noreply@skadits.com'),
            'mail.from.name' => env('MAIL_FROM_NAME', config('app.name')),
        ]);

        // 📨 Prepare email subject & body
        $subject = "🚨 AI Mail Summary Cron Failed for Tenant: {$tenantDb}";
        $body = "
            <h2>AI Mail Summary Cron Error</h2>
            <p><strong>Tenant DB:</strong> {$tenantDb}</p>
            <p><strong>Agent ID:</strong> {$agent_id}</p>
            <p><strong>Contact ID:</strong> {$contact_id}</p>
            <p><strong>Error Message:</strong></p>
            <pre style='background:#f8f9fa;padding:10px;border-radius:5px;border:1px solid #ddd;color:#c00;font-size:13px;'>{$errorMessage}</pre>
            <p><small>Generated at: " . now()->format('Y-m-d H:i:s') . "</small></p>
        ";

        // 🧠 Send email using Laravel Mail (Symfony Mailer compatible)
        \Mail::send([], [], function ($message) use ($subject, $body) {
            $message->to('ragulkumar@skadits.com')
                ->cc([ 'subburaj@skadits.com']) 
                ->subject($subject)
                ->html($body); 
        });


        Log::info("📨 Alert email sent successfully for tenant DB: {$tenantDb}");
    } catch (\Throwable $ex) {
        Log::error("❌ Failed to send alert email for tenant DB: {$tenantDb} — " . $ex->getMessage());
    }
}



}

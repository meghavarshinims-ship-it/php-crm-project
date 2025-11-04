<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use App\Models\Company;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\AiLog;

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
        $apiKey = env('OPENAI_API_KEY');
        if (!$apiKey) {
            throw new \Exception('OpenAI API key missing in .env file');
        }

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
                $moderation = $this->checkModeration($apiKey, $conversationText);

                if (!$moderation['safe']) {
                    AiLog::create([
                        'action' => 'moderation_block',
                        'request_text' => $conversationText,
                        'response_text' => json_encode($moderation, JSON_PRETTY_PRINT),
                        'status' => 2,
                        'model' => 'omni-moderation-latest',
                        'user_id' => 0,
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
                You are a professional CRM AI assistant skilled in analyzing sales email conversations.

                Task:
                - Analyze the conversation below and generate both a concise summary and a professional reply.

                JSON format:
                {
                  \"summary\": {
                    \"lead_health\": \"<2 words>\",
                    \"health_score\": <1–10>,
                    \"executive_summary\": \"<8–10 line summary>\"
                  },
                  \"reply\": {
                    \"subject\": \"<personalized follow-up subject>\",
                    \"body\": \"<persuasive email reply>\",
                    \"to_recipient\": \"<recipient persona>\"
                  }
                }

                Rules:
                - Strictly output valid JSON only (no markdown or commentary)
                - Professional, confident tone
                - Reply must acknowledge context and suggest next step

                Conversation:
                $conversationText
                ";

                // STEP 3 — Call OpenAI
                $response = $this->callOpenAIChat($apiKey, $prompt);
                $content = $response['choices'][0]['message']['content'] ?? '';
                $usage = $response['usage']['total_tokens'] ?? 0;

                $jsonDecoded = json_decode($content, true);
                if (json_last_error() !== JSON_ERROR_NONE && preg_match('/\{(?:[^{}]|(?R))*\}/s', $content, $matches)) {
                    $jsonDecoded = json_decode($matches[0], true);
                }

                if (!is_array($jsonDecoded) || !isset($jsonDecoded['summary']) || !isset($jsonDecoded['reply'])) {
                    throw new \Exception("Invalid JSON for agent_id: {$agent_id}, contact_id: {$contact_id}");
                }

                // STEP 4 — Save to ai_logs
                AiLog::create([
                    'action' => 'email_summary_reply',
                    'request_text' => $conversationText,
                    'response_text' => json_encode($jsonDecoded, JSON_PRETTY_PRINT),
                    'status' => 1,
                    'model' => 'gpt-4.1-nano',
                    'user_id' => 0,
                    'agent_id' => $agent_id,
                    'contact_id' => $contact_id,
                    'total_token_use' => $usage,
                ]);

                EmailLog::where('agent_id', $agent_id)
                    ->where('contact_id', $contact_id)
                    ->update(['ai_status' => 1]);

                DB::commit();
                $processed++;

            } catch (\Exception $e) {
                DB::rollBack();
                $errors++;
                Log::error("AI Cron Error (agent_id={$agent_id}, contact_id={$contact_id}): " . $e->getMessage());
                EmailLog::where('agent_id', $agent_id)
                    ->where('contact_id', $contact_id)
                    ->update(['ai_status' => 3]);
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
    private function callOpenAIChat(string $apiKey, string $prompt): array
    {
        $url = "https://api.openai.com/v1/chat/completions";
        $payload = [
            "model" => "gpt-4.1-nano",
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
}

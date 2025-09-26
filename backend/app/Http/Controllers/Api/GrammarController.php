<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Integration;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class GrammarController extends Controller
{
    public function getprovider(Request $request)
    {
        $provider = $request->provider ?? "Gemini";

        $data = Integration::where("provider", $provider)->first();

        return response()->json([
            "code" => 200,
            "message" => "Provider fetch successfully",
            "data" => $data,
        ]);
    }

    public function deleteProvider(Request $request)
    {
        $request->validate([
            "provider" => [
                "required",
                Rule::in(["OpenAI", "Gemini"])
            ]
        ]);

        $provider = $request->provider;

        $integration = Integration::where("provider", $provider)->first();

        if (!$integration) {
            return response()->json([
                "code" => 404,
                "message" => "Provider not found",
            ], 404);
        }

        $integration->delete();

        return response()->json([
            "code" => 200,
            "message" => "Provider deleted successfully",
        ]);
    }

    public function addProvider(Request $request)
    {
        $request->validate([
            "provider" => [
                "required",
                Rule::in(["OpenAI", "Gemini"])
            ],
            "key" => [
                "nullable"
            ],
            "value" => [
                "required"
            ]
        ]);

        if ($request->provider == "Gemini" && !$request->key) {
            $key = "gemini-1.5-flash-latest";
        } elseif ($request->provider == "OpenAI" && !$request->key) {
            $key = "gpt-4o-mini";
        } else {
            $key = $request->key;
        }

        $data = Integration::updateOrCreate(
            ['provider' => $request->provider],
            ['key' => $key, 'value' => $request->value]
        );

        return response()->json([
            "code" => 200,
            "message" => "Provider set successfully",
            "data" => $data,
        ]);
    }

    public function fixGrammar(Request $request)
    {
        $request->validate([
            "provider" => [
                "required",
                Rule::in(["OpenAI", "Gemini"])
            ],
            'text' => 'required|string',
            'action' => 'nullable|string',
            'tone' => 'nullable|string'
        ]);

        $text = $request->input('text');
        $action = $request->input('action');
        $tone = $request->input('tone');

        // build prompt
        if (!$action) {
            $prompt = "Fix grammar, spelling, and punctuation in the following text. 
                Remove unnecessary special characters (****, ###, @@@, etc.) 
                so the text is clean and professional:\n\n$text";
        } else {
            $prompt = $this->fetchPrompt($action, $tone, $text);
        }

        // 🔑 Fetch from DB (OpenAI provider)
        $integration = Integration::where("provider", $request->provider)->first();

        if (!$integration) {
            return response()->json([
                "error" => $request->provider . " provider not configured"
            ], 400);
        }

        $model = $integration->key;   // e.g., gpt-4o-mini
        $apiKey = $integration->value; // your API key stored in DB

        if ($request->provider == "OpenAI") {
            $response = Http::withHeaders([
                'Authorization' => "Bearer $apiKey",
                'Content-Type'  => 'application/json',
            ])->post("https://api.openai.com/v1/chat/completions", [
                "model" => $model,
                "messages" => [
                    ["role" => "system", "content" => "You are a helpful assistant for grammar correction."],
                    ["role" => "user", "content" => $prompt]
                ],
                "temperature" => 0.7,
            ]);
        } else {
            $response = Http::withHeaders([
                'Content-Type' => 'application/json',
            ])->post("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key=$apiKey", [
                "contents" => [
                    [
                        "parts" => [
                            ["text" => $prompt]
                        ]
                    ]
                ]
            ]);
        }  

        $result = $response->json();

        if ($request->provider == "OpenAI") {
            $result = $result['choices'][0]['message']['content'] ?? 'No result';
        } else {
            $result = $result['candidates'][0]['content']['parts'][0]['text'] ?? 'No result';
        }

        return response()->json([
            'original' => $text,
            'action' => $action,
            'tone' => $tone,
            'result' => $result
        ]);
    }

    public function fetchPrompt($action, $tone, $text)
    {
        $prompt = match ($action) {
            'improve' => "Rewrite the following text so it reads smoothly, is grammatically perfect, and uses natural, fluent English. Enhance clarity, flow, and vocabulary choice without changing the meaning:\n\n$text",
            'shorten' => "Make the following text shorter and more concise. Remove unnecessary words and simplify sentences while keeping the meaning:\n\n$text",
            'lengthen' => "Expand the following text with more details, examples, or explanations. Keep the original meaning but make it richer and more descriptive:\n\n$text",
            'tone' => match (strtolower($tone)) {
                'professional' => "Rewrite the following text in a formal and professional tone. Avoid casual language or slang:\n\n$text",
                'friendly'     => "Rewrite the following text in a warm, approachable, and friendly tone:\n\n$text",
                'creative'     => "Rewrite the following text in a creative and imaginative way. Use expressive language while keeping the meaning:\n\n$text",
                'casual'       => "Rewrite the following text in a casual, conversational tone as if talking to a friend:\n\n$text",
                'persuasive'   => "Rewrite the following text in a persuasive tone that motivates or convinces the reader:\n\n$text",
                default        => "Rewrite the following text in a {$tone} tone:\n\n$text",
            },

            default => "Fix grammar, spelling, and punctuation in the following text. Remove unnecessary special characters (****, ###, etc.) so the text is clean:\n\n$text",
        };

        return $prompt;
    }
}

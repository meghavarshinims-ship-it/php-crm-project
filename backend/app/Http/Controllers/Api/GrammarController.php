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

    public function fixGrammerThroughGpt(Request $request)
    {
        $request->validate([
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
            $prompt = match ($action) {
                'improve'  => "Improve the writing of the following text:\n\n$text",
                'shorten'  => "Make the following text shorter but keep the meaning:\n\n$text",
                'lengthen' => "Make the following text longer and more detailed:\n\n$text",
                'tone'     => "Rewrite the following text in a {$tone} tone. Return only one rewritten version:\n\n$text",
                default    => "Rewrite the text:\n\n$text",
            };
        }

        // 🔑 Fetch from DB (OpenAI provider)
        $integration = Integration::where("provider", "OpenAI")->first();
        if (!$integration) {
            return response()->json([
                "error" => "OpenAI provider not configured"
            ], 400);
        }

        $model = $integration->key;   // e.g., gpt-4o-mini
        $apiKey = $integration->value; // your API key stored in DB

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

        $result = $response->json();

        return response()->json([
            'original' => $text,
            'action' => $action,
            'tone' => $tone,
            'result' => $result['choices'][0]['message']['content'] ?? 'No result'
        ]);
    }

    public function fixGrammerThroughGemini(Request $request)
    {
        $request->validate([
            'text' => 'required|string',
            'action' => 'nullable|string',
            'tone' => 'nullable|string'
        ]);

        $text = $request->input('text');
        $action = $request->input('action');
        $tone = $request->input('tone');

        if (!$action) {
            $prompt = "Fix grammar, spelling, and punctuation (commas, full stops, etc.) in the following text. 
                Also remove any unnecessary special characters (like ****, ###, @@@, etc.) 
                so the text is clean and professional:\n\n$text";
        } else {
            $prompt = match ($action) {
                'improve'  => "Improve the writing of the following text:\n\n$text",
                'shorten'  => "Make the following text shorter but keep the meaning:\n\n$text",
                'lengthen' => "Make the following text longer and more detailed:\n\n$text",
                'tone'     => "Rewrite the following text in a {$tone} tone. Return only one rewritten version:\n\n$text",
                default    => "Rewrite the text:\n\n$text",
            };
        }

        // 🔑 Fetch from DB (Gemini provider)
        $integration = Integration::where("provider", "Gemini")->first();
        if (!$integration) {
            return response()->json([
                "error" => "Gemini provider not configured"
            ], 400);
        }

        $model = $integration->key;   // e.g., gemini-1.5-flash-latest
        $apiKey = $integration->value; // your API key stored in DB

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

        $result = $response->json();

        return response()->json([
            'original' => $text,
            'action' => $action,
            'tone' => $tone,
            'result' => $result['candidates'][0]['content']['parts'][0]['text'] ?? 'No result'
        ]);
    }
}

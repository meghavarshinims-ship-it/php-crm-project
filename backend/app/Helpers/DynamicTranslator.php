<?php

namespace App\Helpers;

use Illuminate\Support\Facades\Cache;

class DynamicTranslator
{
    /**
     * Auto translate dynamic content (database text, notifications, etc.)
     *
     * @param string $text        Input text to translate
     * @param string $targetLang  Target language code (ex: 'ar', 'hi', 'fr')
     * @return string
     */
    public static function auto_translate(string $text, string $targetLang = 'en'): string
    {
        // If language is English or text is empty — return original
        if ($targetLang === 'en' || trim($text) === '') {
            return $text;
        }

        // Cache key (avoids repeated API calls)
        $cacheKey = "auto_translate_" . md5($text . "_" . $targetLang);

        return Cache::remember($cacheKey, 60 * 60 * 24, function () use ($text, $targetLang) {

            try {
                // Call Google Translate (unofficial API endpoint)
                $url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl="
                    . $targetLang . "&dt=t&q=" . urlencode($text);

                $response = file_get_contents($url);

                if (!$response) {
                    return $text; // fallback
                }

                $result = json_decode($response, true);

                // Extract translated text
                if (isset($result[0][0][0])) {
                    return $result[0][0][0];
                }

            } catch (\Exception $e) {
                // Log error
                \Log::error("DynamicTranslator error: " . $e->getMessage());
            }

            // Fallback: return original text
            return $text;
        });
    }
}

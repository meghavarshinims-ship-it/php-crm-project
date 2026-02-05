<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class MessageInboxResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');

        return [
            "id" => $this->id,
            "loggable_id" => $this->loggable_id,
            "loggable_type" => $this->loggable_type,
            "type" => $this->type,
            "to" => $this->to,

            "message" => DynamicTranslator::auto_translate(
                $this->shouldShowMessage($this->message) ? $this->message : '',
                $lang
            ),

            "formatted_created_at" => $this->created_at
                ? refactorDateTimezone($this->created_at, 'd M Y, h:i A')
                : null,

            // ✅ ONLY required contact data
            "loggable" => $this->loggable ? [
                "id" => $this->loggable->id,
                "first_name" => $this->loggable->first_name ?? null,
                "last_name"  => $this->loggable->last_name ?? null,
                "phone_no" => $this->loggable->phone_no ?? null,
            ] : null,
        ];
    }

    private function shouldShowMessage(?string $message): bool
    {
        if (empty($message)) {
            return false;
        }

        $mediaMessages = [
            '[Image]',
            '[Video]',
            '[Audio message]',
            '[Document]',
            '[Sticker]',
        ];

        foreach ($mediaMessages as $mediaType) {
            if (str_starts_with(trim($message), $mediaType)) {
                return false;
            }
        }

        if (preg_match('/^\[Unsupported message type:.*\]$/i', trim($message))) {
            return false;
        }

        return true;
    }
}

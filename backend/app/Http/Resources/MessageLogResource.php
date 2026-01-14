<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Models\Tenant\WhatsAppTemplate;
use App\Helpers\DynamicTranslator;
class MessageLogResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {

        $templateData = null;
        $lang = $request->get('lang', 'en');
        // Check if this is a template message
        if ($this->type === 'WHATSAPP' && $this->template_id) {
            $template = WhatsAppTemplate::find($this->template_id);
            if ($template) {
                $templateData = [
                    'id' => $template->id,
                    'name' => $template->name,
                    'language' => $template->language,
                    'category' => $template->category,
                    'status' => $template->status,
                    'components' => $template->components,
                    'parameters' => $this->template_parameters ? json_decode($this->template_parameters, true) : [],
                    'preview_text' => $this->getPreviewText($template->components),
                    'media_urls' => $template->media_urls,
                ];
            }
        }
        $formattedCreatedAt = $this->created_at
            ? refactorDateTimezone($this->created_at, 'd M Y, h:i A')
            : null;
        

        return [
            "id" => $this->id,
            "loggable_id" => $this->loggable_id,
            "loggable_type" => $this->loggable_type,
            "type" => $this->type,
            "to" => $this->to,
            "message" => DynamicTranslator::auto_translate($this->shouldShowMessage($this->message) ? $this->message : '',$lang),
            "status" => $this->status,
            "direction" => $this->direction,
            "is_read" => $this->is_read,
            "response" => $this->response,
            "attachments" => $this->attachments,
            "formatted_created_at" => DynamicTranslator::auto_translate($formattedCreatedAt, $lang),
            // Template data (only for template messages)
            'template_data' => $templateData,
            'is_template_message' => !is_null($templateData),
            "loggable" => new ContactResource(
                $this->loggable
            ), 
        ];
    }
     /**
     * Get preview text from components
     */
    private function getPreviewText(array $components): string
    {
        $preview = '';

        foreach ($components as $component) {
            switch ($component['type']) {
                case 'HEADER':
                    if (isset($component['text'])) {
                        $preview .= $component['text'] . "\n\n";
                    }
                    break;

                case 'BODY':
                    if (isset($component['text'])) {
                        $preview .= $component['text'] . "\n\n";
                    }
                    break;

                case 'FOOTER':
                    if (isset($component['text'])) {
                        $preview .= $component['text'];
                    }
                    break;
            }
        }

        return trim($preview);
    }
    /**
     * ✅ Determine if message content should be displayed
     */
    private function shouldShowMessage(?string $message): bool
    {
        if (empty($message)) {
            return false;
        }

        // List of media message types that should not show the message content
        $mediaMessages = [
            '[Image]',
            '[Video]', 
            '[Audio message]',
            '[Document]',
            '[Sticker]'
        ];

        // Check if the message starts with any of the media indicators
        foreach ($mediaMessages as $mediaType) {
            if (str_starts_with(trim($message), $mediaType)) {
                return false;
            }
        }

        // Also check for messages that contain only media indicators (case-insensitive)
        $cleanMessage = trim($message);
        $mediaMessagesLowercase = array_map('strtolower', $mediaMessages);
        
        if (in_array(strtolower($cleanMessage), $mediaMessagesLowercase)) {
            return false;
        }

        // Check for unsupported message types pattern
        if (preg_match('/^\[Unsupported message type:.*\]$/i', $cleanMessage)) {
            return false;
        }

        return true;
    }
}

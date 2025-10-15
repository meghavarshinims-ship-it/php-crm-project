<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Models\Tenant\WhatsAppTemplate;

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

        return [
            "id" => $this->id,
            "loggable_id" => $this->loggable_id,
            "loggable_type" => $this->loggable_type,
            "type" => $this->type,
            "to" => $this->to,
            "message" => $this->message,
            "status" => $this->status,
            "direction" => $this->direction,
            "is_read" => $this->is_read,
            "response" => $this->response,
            "attachments" => $this->attachments,
            "formatted_created_at" => $this->created_at 
                ? refactorDateTimezone($this->created_at, 'd M Y, h:i A') 
                : null,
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
}

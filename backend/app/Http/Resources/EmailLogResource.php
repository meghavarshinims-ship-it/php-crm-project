<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class EmailLogResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        // Get language and translation flag from request
        $lang = $request->get('lang', 'en');
        $provider_arr = !empty($this->provider)? explode(' - ', $this->provider):[];
        $provider = '';
        if(!empty($provider_arr)){
            $provider = $provider_arr[0];
        }
        $translate = $request->get('translation', false);
        
        // Helper function for conditional translation
        $translateField = function ($value) use ($translate, $lang) {
            if (!$translate || empty($value)) {
                return $value;
            }
            return DynamicTranslator::auto_translate($value, $lang);
        };
        
        return [
            "id" => $this->id,
            "agent_id" => $this->agent_id,
            "to_email" => $this->to_email,
            "cc" => $this->cc,
            "bcc" => $this->bcc,
            "subject" => $translateField($this->subject ?? ''),
            "body" => $translateField($this->body ?? ''),
            "sent_at" => $this->sent_at,
            "parent_id" => $this->parent_id,

            "formatted_sent_at" => $this->sent_at 
                ? refactorDateTimezone($this->sent_at, 'M d, Y h:i a') 
                : null,

            "inbox_formatted_received_at" => $this->received_at 
                ? refactorDateTimezone($this->received_at, 'D d/m/Y H:i') 
                : null,

            "inbox_formatted_sent_at" => $this->sent_at 
                ? refactorDateTimezone($this->sent_at, 'D d/m/Y H:i') 
                : null,

            "status" => $this->status,
            "contact_id" => $this->contact_id,
            "is_read" => $this->is_read,
            "is_favorite" => $this->is_favorite,
            'attachments' => $this->attachments,

            // Pass translation parameters to nested resources
            "employee" => $this->whenLoaded('agent', function () use ($lang, $translate) {
                return new EmployeeResource($this->agent);
            }),

            "contact" => $this->whenLoaded('contact', function () use ($lang, $translate) {
                return new EmailLogContactResource($this->contact);
            }),
            
            'replies' => $this->whenLoaded('replies', function () use ($lang, $translate) {
                // Create custom request for nested replies
                $customRequest = new \Illuminate\Http\Request();
                $customRequest->merge([
                    'lang' => $lang,
                    'translation' => $translate
                ]);
                return EmailLogResource::collection($this->replies)->toArray($customRequest);
            }),
            'connected_email' => $this->connected_email,
            'provider'       => $provider
        ];
    }
}
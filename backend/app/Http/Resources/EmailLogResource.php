<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EmailLogResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            "id" => $this->id,
            "agent_id" => $this->agent_id,
            "to_email" => $this->to_email,
            "cc" => $this->cc,
            "bcc" => $this->bcc,
            "subject" => $this->subject,
            "body" => $this->body,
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

            // "agent" => new EmployeeResource(
            //     $this->agent
            // ),

            // "contact" => new ContactResource(
            //     $this->contact
            // ),
            "contact" => new EmailLogContactResource(
                $this->contact
            ),
            'replies' => EmailLogResource::collection($this->replies),
        ];
    }
}

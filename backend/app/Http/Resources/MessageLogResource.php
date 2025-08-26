<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MessageLogResource extends JsonResource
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
            "formatted_created_at" => $this->created_at->format('d M Y, h:i A'),

            "loggable" => new ContactResource(
                $this->loggable
            ), 
        ];
    }
}

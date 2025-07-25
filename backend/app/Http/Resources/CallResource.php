<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CallResource extends JsonResource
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
            "contact_id" => $this->contact_id,
            "from_number" => $this->from_number,
            "to_number" => $this->to_number,
            "sid" => $this->sid,
            "status" => $this->status,
            "call_at" => $this->call_at,

            "contact" => new ContactResource(
                $this->contact
            ),
        ];
    }
}

<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SecondaryContactResource extends JsonResource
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
            "first_name" => $this->first_name,
            "last_name" => $this->last_name,
            "relationship" => $this->relationship,
            "email" => $this->email,
            "mobile_no" => $this->mobile_no,
            "notes" => $this->notes,
        ];
    }
}

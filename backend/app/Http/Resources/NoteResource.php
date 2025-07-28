<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class NoteResource extends JsonResource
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
            "note" => $this->note,
            "date" => optional($this->updated_at ?? $this->created_at)->format('F d, Y'),

            "agent" => new EmployeeResource(
                $this->agent
            ),
            
            "contact" => new ContactResource(
                $this->contact
            ),
        ];
    }
}

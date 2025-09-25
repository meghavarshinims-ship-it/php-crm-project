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
            "opportunity_id" => $this->opportunity_id,
            "note" => $this->note,
            "date" => $this->updated_at || $this->created_at
                ? refactorDateTimezone($this->updated_at ?? $this->created_at, 'F d, Y h:i A')
                : null,
            'attachments' => $this->attachments,

            "agent" => new EmployeeResource(
                $this->agent
            ),
            
            "contact" => new ContactResource(
                $this->contact
            ),

            // "opportunity" => new OpportunityResource(
            //     $this->opportunity
            // )
        ];
    }
}

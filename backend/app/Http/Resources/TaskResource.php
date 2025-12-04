<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TaskResource extends JsonResource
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
            "title" => $this->title,
            "description" => $this->description,
            "status" => $this->status,
            "start_date" => $this->start_date,
            "opportunity_id" => $this->opportunity_id,
            "contact_id" => $this->contact_id,
            'status'      => $this->status,
            'priority'    => $this->priority, 
            "formatted_start_date" => $this->start_date 
                ? refactorDateTimezone($this->start_date, "d/m/Y") 
                : null,
            "due_date" => $this->due_date,
            'start_time' => $this->start_time, // HH:MM
            'end_time' => $this->end_time,     // HH:MM

            // appointment datetimes
            'appointment_start_time' => $this->appointment_start_time ? $this->appointment_start_time : null,
            'appointment_end_time' => $this->appointment_end_time ? $this->appointment_end_time : null,

            // appointment id
            'appointment_id' => $this->appointment_id ?? null,
            "created_at" => $this->created_at,
            "formatted_due_date" => $this->due_date 
                ? refactorDateTimezone($this->due_date, "d/m/Y") 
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

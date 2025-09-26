<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AppointmentResource extends JsonResource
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
            "agent_id" => $this->agent_id,
            "title" => $this->title,
            "date" => $this->date,
            "time" => $this->time,
            "description" => $this->description,
            "location" => $this->location,
            "meeting_link" => $this->meeting_link,
            "formatted_date" => refactorDateTimezone($this->date, "m/d/Y"),
            "formatted_time" => refactorDateTimezone($this->time, "h:i A"),

            "agent" => new EmployeeResource(
                $this->agent
            ),
            "contact" => new ContactResource(
                $this->contact
            ),
        ];
    }
}

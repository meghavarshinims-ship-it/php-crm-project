<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SavedRouteStopResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'appointment_id' => $this->appointment_id,
            'contact_id' => $this->contact_id,
            'stop_order' => $this->stop_order,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'appointment' => new CalendarAppointmentResource($this->whenLoaded('appointment')),
            'contact' => new ContactResource($this->whenLoaded('contact')),
        ];
    }
}

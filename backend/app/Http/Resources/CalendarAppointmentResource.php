<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CalendarAppointmentResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray($request)
    {
        $calendarTimezone = $this->calendar->timezone->name ?? config('app.timezone');
        $start = convertToUserTimezone($this->start_time, $calendarTimezone);
        $end   = convertToUserTimezone($this->end_time, $calendarTimezone);
        return [
            'id'                => $this->id,
            'calendar_id'       => $this->calendar_id,
            'first_name'        => $this->first_name,
            'last_name'         => $this->last_name,
            'email'             => $this->email,
            'phone'             => $this->phone,
            'appointment_title' => $this->appointment_title,
            'status'            => $this->status,
            'start_time'        => $start?->format('m-d-Y H:i'),
            'end_time'          => $end?->format('m-d-Y H:i'),
            'additional_info'   => $this->additional_info,
            'meeting_location'  => $this->meeting_location,
            'meeting_url'       => $this->meeting_url,
            'appointment_source' => $this->appointment_source,
            'opportunity_id' => $this->opportunity_id,
            'opportunity' => $this->opportunity,
            'calendar'    => new CalendarResource($this->whenLoaded('calendar')),
            'team_member' => new EmployeeResource($this->whenLoaded('teamMember')),
            'contact'     => new ContactResource($this->whenLoaded('contact')),
        ];
    }
}
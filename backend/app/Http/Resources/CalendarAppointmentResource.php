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
        $start = \Carbon\Carbon::parse($this->start_time);
        $end   = \Carbon\Carbon::parse($this->end_time);
        return [
            'id'                => $this->id,
            'calendar_id'       => $this->calendar_id,
            'first_name'        => $this->first_name,
            'last_name'         => $this->last_name,
            'email'             => $this->email,
            'phone'             => $this->phone,
            'appointment_title' => $this->appointment_title,
            'status'            => $this->status,
            'start_time'        =>  $start->format('M d, Y h:i A'),
            'end_time'          => $end->format('M d, Y h:i A'),
            'additional_info'   => $this->additional_info,
            'meeting_location'  => $this->meeting_location,
            'meeting_url'       => $this->meeting_url,
            'appointment_source' => $this->appointment_source,
            'opportunity_id' => $this->opportunity_id,
            'opportunity' => $this->opportunity,
            'reminder_enabled'   => $this->reminder_enabled,
            'reminder_before_minutes' => $this->reminder_before_minutes,
            'user_timezone'    => $this->user_timezone,
            'reminder_type'     => $this->reminder_type,
            'calendar'    => new CalendarResource($this->whenLoaded('calendar')),
            'team_member' => new EmployeeResource($this->whenLoaded('teamMember')),
            'contact'     => new ContactResource($this->whenLoaded('contact')),
        ];
    }
}
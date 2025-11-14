<?php 
namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Carbon\Carbon;

class CalendarAppointmentResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray($request)
    {
        // Get calendar timezone or fallback to app timezone
        $calendarTimezone = optional($this->calendar->timezone)->name ?? config('app.timezone');

        // Parse times from UTC
        $startUTC = Carbon::parse($this->start_time, 'UTC');
        $endUTC   = Carbon::parse($this->end_time, 'UTC');

        // Convert to calendar timezone
        $startCal = $startUTC->copy()->setTimezone($this->user_timezone);
        $endCal   = $endUTC->copy()->setTimezone($this->user_timezone);

        return [
            'id'                => $this->id,
            'calendar_id'       => $this->calendar_id,
            'first_name'        => $this->first_name,
            'last_name'         => $this->last_name,
            'email'             => $this->email,
            'phone'             => $this->phone,
            'appointment_title' => $this->appointment_title,
            'status'            => $this->status,

            // Return times in calendar timezone
            'start_time'        => $startCal->format('M d, Y h:i A'),
            'end_time'          => $endCal->format('M d, Y h:i A'),

            'additional_info'   => $this->additional_info,
            'meeting_location'  => $this->meeting_location,
            'meeting_url'       => $this->meeting_url,
            'appointment_source'=> $this->appointment_source,
            'opportunity_id'    => $this->opportunity_id,
            'opportunity'       => $this->opportunity,
            'reminder_enabled'  => $this->reminder_enabled,
            'reminder_before_minutes' => $this->reminder_before_minutes,
            'user_timezone'     => $this->user_timezone,
            'reminder_type'     => $this->reminder_type,
            'person_address'     => $this->person_address ?? null,
            'calendar'          => new CalendarResource($this->whenLoaded('calendar')),
            'team_member'       => new EmployeeResource($this->whenLoaded('teamMember')),
            'contact'           => new ContactResource($this->whenLoaded('contact')),
            'guest_list'         => $this->guest_list,
            'guest_contacts'     => ContactResource::collection($this->whenLoaded('contacts')),
            'guest_non_contacts' => $this->non_contact_guest_emails,
            'appointment_color' => $this->appointment_color,
        ];
    }
}

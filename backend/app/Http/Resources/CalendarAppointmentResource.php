<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Carbon\Carbon;
use App\Helpers\DynamicTranslator;

class CalendarAppointmentResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    protected $view;

    public function __construct($resource, $view = '')
    {
        parent::__construct($resource);
        $this->view = $view;
    }

    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray($request)
    {
         $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
<<<<<<< HEAD
        if ($this->view == 'list') {
            return [
                'id'                => $this->id,
                'calendar_id'       => $this->calendar_id,
                'appointment_title' => !empty($this->appointment_title) ? DynamicTranslator::auto_translate($this->appointment_title, $lang) : '',
                'appointment_color' => $this->appointment_color,
                'start_time'        => $this->start_time,
                'end_time'          => $this->end_time,
                'meeting_location'  => !empty($this->meeting_location) ? DynamicTranslator::auto_translate($this->meeting_location, $lang) : '',
            ];
        }

        if ($this->view == 'detail') {
            return [
                'id'                      => $this->id,
                'calendar_id'             => $this->calendar_id,
                'guest_list'              => $this->guest_list,
                'appointment_color'       => $this->appointment_color,
                'start_time'              => $this->start_time,
                'end_time'                => $this->end_time,
                'additional_info'         => !empty($this->additional_info) ? DynamicTranslator::auto_translate($this->additional_info, $lang) : $this->additional_info,
                'reminder_before_minutes' => $this->reminder_before_minutes,
                'user_timezone'           => $this->user_timezone,
                'meeting_location'        => !empty($this->meeting_location) ? DynamicTranslator::auto_translate($this->meeting_location, $lang) : '',
                'appointment_title'       => !empty($this->appointment_title) ? DynamicTranslator::auto_translate($this->appointment_title, $lang) : '',
                'calendar'          => new CalendarResource($this->whenLoaded('calendar')),
            ];
        }
=======
        
>>>>>>> e028fd818f62accd8410cc95e4ed22778e2849b2
        
       
        
        // Get calendar timezone or fallback to app timezone
        $calendarTimezone = optional($this->calendar->timezone)->name ?? config('app.timezone');
        
        // Parse times from UTC
        $start = \Carbon\Carbon::parse($this->start_time, 'UTC')
                    ->setTimezone($this->user_timezone);
        $end = \Carbon\Carbon::parse($this->end_time, 'UTC')
                    ->setTimezone($this->user_timezone);
        
        // Convert to calendar timezone
        

        $guestList = $this->guest_list ?? [];
        $guestList = isset($guestList['email']) ? [$guestList] : array_values($guestList);
        
        // Use refactorDateTimezone function for both dates
        if ($this->view == 'list') {
            return [
                'id'                => $this->id,
                'calendar_id'       => $this->calendar_id,
                'appointment_title' => !empty($this->appointment_title) ? DynamicTranslator::auto_translate($this->appointment_title, $lang) : '',
                'appointment_color' => $this->appointment_color,
                'start_time'        => refactorDateTimezone($start, 'M d, Y h:i A',false),
                'end_time'          => refactorDateTimezone($end, 'M d, Y h:i A',false),
                'meeting_location'  => !empty($this->meeting_location) ? DynamicTranslator::auto_translate($this->meeting_location, $lang) : '',
            ];
        }

        if ($this->view == 'detail') {
            return [
                'id'                      => $this->id,
                'calendar_id'             => $this->calendar_id,
                'guest_list'              => $this->guest_list,
                'appointment_color'       => $this->appointment_color,
                'start_time'              => refactorDateTimezone($start, 'M d, Y h:i A',false),
                'end_time'                => refactorDateTimezone($end, 'M d, Y h:i A',false),
                'additional_info'         => !empty($this->additional_info) ? DynamicTranslator::auto_translate($this->additional_info, $lang) : $this->additional_info,
                'reminder_before_minutes' => $this->reminder_before_minutes,
                'user_timezone'           => $this->user_timezone,
                'meeting_location'        => !empty($this->meeting_location) ? DynamicTranslator::auto_translate($this->meeting_location, $lang) : '',
                'appointment_title'       => !empty($this->appointment_title) ? DynamicTranslator::auto_translate($this->appointment_title, $lang) : '',
            ];
        }
        
        if (!empty($request->all())) {
            return [
                'id'                => $this->id,
                'calendar_id'       => $this->calendar_id,
                'first_name'        => !empty($this->first_name) ? DynamicTranslator::auto_translate($this->first_name, $lang) : '',
                'last_name'         => !empty($this->last_name) ? DynamicTranslator::auto_translate($this->last_name, $lang) : '',
                'email'             => $this->email,
                'phone'             => $this->phone,
                'appointment_title' => !empty($this->appointment_title) ? DynamicTranslator::auto_translate($this->appointment_title, $lang) : '',
                'status'            => $this->status,

                // Use refactorDateTimezone function
                'start_time' => refactorDateTimezone($start, 'M d, Y h:i A',false),
                'end_time'   => refactorDateTimezone($end, 'M d, Y h:i A',false),

                'additional_info'   => !empty($this->additional_info) ? DynamicTranslator::auto_translate($this->additional_info, $lang) : $this->additional_info,
                'meeting_location'  => !empty($this->meeting_location) ? DynamicTranslator::auto_translate($this->meeting_location, $lang) : '',
                'meeting_url'       => $this->meeting_url,
                'appointment_source' => !empty($this->appointment_source) ? DynamicTranslator::auto_translate($this->appointment_source, $lang) : $this->appointment_source,
                'opportunity_id'    => $this->opportunity_id,
                'opportunity'       => $this->opportunity,
                'reminder_enabled'  => $this->reminder_enabled,
                'reminder_before_minutes' => $this->reminder_before_minutes,
                'user_timezone'     => $this->user_timezone,
                'reminder_type'     => $this->reminder_type,
                'person_address'     =>  !empty($this->person_address) ? DynamicTranslator::auto_translate($this->person_address,$lang) : $this->person_address,
                'calendar'          => new CalendarResource($this->whenLoaded('calendar')),
                'team_member'       => new EmployeeResource($this->whenLoaded('teamMember')),
                'contact'           => new ContactResource($this->whenLoaded('contact')),
                'guest_list'         => $guestList,
                'guest_contacts'     => ContactResource::collection($this->whenLoaded('contacts')),
                'guest_non_contacts' => $this->non_contact_guest_emails,
                'appointment_color' => $this->appointment_color,
            ];
        } else {
            return [
                'id'                => $this->id,
                'calendar_id'       => $this->calendar_id,
                'appointment_title' => $this->appointment_title,
                'status'            => $this->status,
                'phone' =>$this->phone,
                 'first_name' =>$this->first_name,
                 'email' =>$this->email,
                // Use refactorDateTimezone function
                'start_time' => refactorDateTimezone($start, 'M d, Y h:i A'),
                'end_time'   => refactorDateTimezone($end, 'M d, Y h:i A'),

                'additional_info'   => $this->additional_info,
                'meeting_location'  => !empty($this->meeting_location) ? DynamicTranslator::auto_translate($this->meeting_location, $lang) : '',
                'meeting_url'       => $this->meeting_url,
                'appointment_source' => $this->appointment_source,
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
                'guest_list'         => $guestList,
                'guest_contacts'     => ContactResource::collection($this->whenLoaded('contacts')),
                'guest_non_contacts' => $this->non_contact_guest_emails,
                'appointment_color' => $this->appointment_color,
            ];
        }
    }
}
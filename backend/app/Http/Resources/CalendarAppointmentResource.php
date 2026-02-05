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
        
        // Get the timezone to use for display
        // Use user_timezone from appointment, or request timezone, or default to UTC
        $displayTimezone = $this->user_timezone ?? 
                          $request->get('timezone', 'UTC');
        
        // Parse UTC times and convert to display timezone
        $start = Carbon::parse($this->start_time, 'UTC')
                    ->setTimezone($displayTimezone);
        
        $end = Carbon::parse($this->end_time, 'UTC')
                    ->setTimezone($displayTimezone);
        
        // Format directly without refactorDateTimezone if it's causing issues
        // Or fix refactorDateTimezone function to handle timezone properly
        
        $guestList = $this->guest_list ?? [];
        $guestList = isset($guestList['email']) ? [$guestList] : array_values($guestList);
        
        // FIXED: Format dates directly to avoid timezone issues
        $formattedStart = refactorDateTimezone($start, 'M d, Y h:i A', false, $this->user_timezone);
        $formattedEnd = refactorDateTimezone($end, 'M d, Y h:i A', false, $this->user_timezone);
        
        // Alternative: Use refactorDateTimezone with proper parameters
        // $formattedStart = refactorDateTimezone($this->start_time, 'M d, Y h:i A', $displayTimezone);
        // $formattedEnd = refactorDateTimezone($this->end_time, 'M d, Y h:i A', $displayTimezone);

        if ($this->view == 'list') {
            return [
                'id'                => $this->id,
                'calendar_id'       => $this->calendar_id,
                'appointment_title' => !empty($this->appointment_title) ? DynamicTranslator::auto_translate($this->appointment_title, $lang) : '',
                'appointment_color' => $this->appointment_color,
                'start_time'        => $formattedStart,
                'end_time'          => $formattedEnd,
                'meeting_location'  => !empty($this->meeting_location) ? DynamicTranslator::auto_translate($this->meeting_location, $lang) : '',
                'appointment_source'=> !empty($this->appointment_source) ? $this->appointment_source : '',
               'contact'           => $this->whenLoaded('contact', function() use ($lang, $translate) {
                    return [
                        'id'         => $this->contact->id,
                        'first_name' => $translate && $this->contact->first_name
                            ? DynamicTranslator::auto_translate($this->contact->first_name, $lang)
                            : $this->contact->first_name,
                        'last_name'  => $translate && $this->contact->last_name
                            ? DynamicTranslator::auto_translate($this->contact->last_name, $lang)
                            : $this->contact->last_name,
                        'full_name'  => $translate && $this->contact->full_name
                            ? DynamicTranslator::auto_translate($this->contact->full_name, $lang)
                            : $this->contact->full_name,
                        'profile'    => $this->contact->profile ? url($this->contact->profile) : null,
                        'address'    => $translate && $this->contact->address
                            ? DynamicTranslator::auto_translate($this->contact->address, $lang)
                            : $this->contact->address,
                        'latitude'   => $this->contact->latitude,
                        'longitude'  => $this->contact->longitude,
                        'geo_status' => $this->contact->geo_status,
                        'city'       => $this->whenLoaded('contact.city', function() use ($lang, $translate) {
                            return [
                                'id'   => $this->contact->city->id ?? null,
                                'name' => ($translate && isset($this->contact->city->name))
                                    ? DynamicTranslator::auto_translate($this->contact->city->name, $lang)
                                    : ($this->contact->city->name ?? null),
                            ];
                        }),
                        'state'      => $this->whenLoaded('contact.state', function() use ($lang, $translate) {
                            return [
                                'id'   => $this->contact->state->id ?? null,
                                'name' => ($translate && isset($this->contact->state->name))
                                    ? DynamicTranslator::auto_translate($this->contact->state->name, $lang)
                                    : ($this->contact->state->name ?? null),
                            ];
                        }),
                    ];
                }),
            ];
        }

        if ($this->view == 'detail') {
            // Enrich guest_list with contact names
            $enrichedGuestList = [];
            if (!empty($this->guest_list) && is_array($this->guest_list)) {
                foreach ($this->guest_list as $guest) {
                    $guestData = [
                        'contact_id' => $guest['contact_id'] ?? null,
                        'email' => $guest['email'] ?? null,
                    ];
                    
                    // If contact_id exists, fetch the contact's first and last name
                    if (!empty($guest['contact_id'])) {
                        $contact = \App\Models\Tenant\Contact::select('first_name', 'last_name')
                            ->find($guest['contact_id']);
                        if ($contact) {
                            $guestData['name'] = trim(($contact->first_name ?? '') . ' ' . ($contact->last_name ?? ''));
                        }
                    }
                    
                    $enrichedGuestList[] = $guestData;
                }
            }
            
            return [
                'id'                      => $this->id,
                'calendar_id'             => $this->calendar_id,
                'guest_list'              => $enrichedGuestList,
                'appointment_color'       => $this->appointment_color,
                'start_time'              => $formattedStart,
                'end_time'                => $formattedEnd,
                'additional_info'         => !empty($this->additional_info) ? DynamicTranslator::auto_translate($this->additional_info, $lang) : $this->additional_info,
                'reminder_before_minutes' => $this->reminder_before_minutes,
                'user_timezone'           => $this->user_timezone,
                'meeting_location'        => !empty($this->meeting_location) ? DynamicTranslator::auto_translate($this->meeting_location, $lang) : '',
                'appointment_title'       => !empty($this->appointment_title) ? DynamicTranslator::auto_translate($this->appointment_title, $lang) : '',
                'meeting_url'             => $this->meeting_url,
                'appointment_source'       => !empty($this->appointment_source) ? DynamicTranslator::auto_translate($this->appointment_source, $lang) : $this->appointment_source,
                'person_address'         =>  !empty($this->person_address) ? DynamicTranslator::auto_translate($this->person_address,$lang) : $this->person_address,
                'reminder_type'           => $this->reminder_type,
                "reminder_enabled"        => $this->reminder_enabled,
                
            ];
        }
        
        if (!empty($request->all())) {
            return [
                'id'                => $this->id,
                'calendar_id'       => $this->calendar_id,
                'name'              => trim((!empty($this->first_name) ? DynamicTranslator::auto_translate($this->first_name, $lang) : '') . ' ' . (!empty($this->last_name) ? DynamicTranslator::auto_translate($this->last_name, $lang) : '')),
                'email'             => $this->email,
                'phone'             => $this->phone,
                'appointment_title' => !empty($this->appointment_title) ? DynamicTranslator::auto_translate($this->appointment_title, $lang) : '',
                'status'            => $this->status,
                'start_time'        => $formattedStart,
                'end_time'          => $formattedEnd,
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
                'name' => trim(($this->first_name ?? '') . ' ' . ($this->last_name ?? '')),
                'email' =>$this->email,
                'start_time'        => $formattedStart,
                'end_time'          => $formattedEnd,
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
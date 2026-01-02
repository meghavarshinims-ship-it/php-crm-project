<?php 
namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Carbon\Carbon;
use App\Helpers\DynamicTranslator;

class CalendarAppointmentResource extends JsonResource
{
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
        $translation = $request->get('translation', false);
        $lang = $request->get('lang', 'en');

        // Get calendar timezone or fallback to app timezone
        $calendarTimezone = optional($this->calendar->timezone)->name ?? config('app.timezone');
        
        // Parse times from UTC
        $startUTC = Carbon::parse($this->start_time, 'UTC');
        $endUTC   = Carbon::parse($this->end_time, 'UTC');

        // Convert to user's timezone
        $startUser = $startUTC->copy()->setTimezone($this->user_timezone);
        $endUser   = $endUTC->copy()->setTimezone($this->user_timezone);
        
        // Helper function for translation
        $translate = function ($text) use ($lang) {
            if (!is_string($text) || trim($text) === '') {
                return $text;
            }

            return DynamicTranslator::auto_translate($text, $lang);
        };

        // Common data structure with translation
        $baseData = [
            'id'                => $this->id,
            'calendar_id'       => $this->calendar_id,
            'first_name'        => $translate($this->first_name),
            'last_name'         => $translate($this->last_name),
            'email'             => $this->email,
            'phone'             => $this->phone,
            'appointment_title' => $translate($this->appointment_title),
            'status'            => $translate($this->status),
            
            // Return times in user's timezone
            'start_time'        => $startUser->format('M d, Y h:i A'),
            'end_time'          => $endUser->format('M d, Y h:i A'),
            
            // Raw timestamps for calculations if needed
            'start_timestamp'   => $startUTC->timestamp,
            'end_timestamp'     => $endUTC->timestamp,
            
            'additional_info'   => $translate($this->additional_info),
            'meeting_location'  => $translate($this->meeting_location),
            'meeting_url'       => $this->meeting_url,
            'appointment_source'=> $translate($this->appointment_source),
            'opportunity_id'    => $this->opportunity_id,
            'reminder_enabled'  => $this->reminder_enabled,
            'reminder_before_minutes' => $this->reminder_before_minutes,
            'user_timezone'     => $this->user_timezone,
            'reminder_type'     => $translate($this->reminder_type),
            'person_address'    => $translate($this->person_address),
            'appointment_color' => $this->appointment_color,
            'guest_list'        => $this->guest_list,
            'guest_non_contacts' => $this->non_contact_guest_emails,
            
            // Geodata from primary contact
            'latitude'          => $this->contact?->latitude,
            'longitude'         => $this->contact?->longitude,
            'geo_status'        => $this->contact?->geo_status,
            'city'              => $this->contact?->city?->name,
            'state'             => $this->contact?->state?->name,
            
            // Formatted dates in different formats
            'formatted_start_date' => $startUser->format('Y-m-d'),
            'formatted_start_time' => $startUser->format('H:i'),
            'formatted_end_date'   => $endUser->format('Y-m-d'),
            'formatted_end_time'   => $endUser->format('H:i'),
        ];
        
        // Add view-specific data
        if ($this->view == 'list') {
            // List view - minimal data
            return array_merge($baseData, [
                'calendar_name' => $this->relationLoaded('calendar') && $this->calendar 
                    ? $translate($this->calendar->name)
                    : '',
                'team_member_name' => $this->relationLoaded('teamMember') && $this->teamMember 
                    ? trim(
                        $translate($this->teamMember->first_name) . ' ' . 
                        ($this->teamMember->last_name ? $translate($this->teamMember->last_name) : '')
                      ) 
                    : '',
                'contact_name' => $this->relationLoaded('contact') && $this->contact 
                    ? trim(
                        $translate($this->contact->first_name) . ' ' . 
                        ($this->contact->last_name ? $translate($this->contact->last_name) : '')
                      ) 
                    : '',
            ]);
        } else {
            // Detailed view - full relations
            return array_merge($baseData, [
                'calendar'          => $this->whenLoaded('calendar', function () use ($lang) {
                    return new CalendarResource($this->calendar);
                }),
                'team_member'       => $this->whenLoaded('teamMember', function () use ($lang) {
                    return new EmployeeResource($this->teamMember);
                }),
                'contact'           => $this->whenLoaded('contact', function () use ($lang) {
                    return new ContactResource($this->contact);
                }),
                'opportunity'       => $this->whenLoaded('opportunity', function () use ($translate) {
                    return $this->opportunity ? [
                        'id' => $this->opportunity->id,
                        'name' => $translate($this->opportunity->opportunity_name),
                        'value' => $this->opportunity->opportunity_value,
                    ] : null;
                }),
                'guest_contacts'     => $this->whenLoaded('contacts', function () {
                    return ContactResource::collection($this->contacts);
                }),
                
                // Additional metadata
                'created_at' => $this->created_at,
                'updated_at' => $this->updated_at,
                'formatted_created_at' => $this->created_at ? refactorDateTimezone($this->created_at, 'M d, Y h:i a') : null,
                'formatted_updated_at' => $this->updated_at ? refactorDateTimezone($this->updated_at, 'M d, Y h:i a') : null,
            ]);
        }
    }
}
<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CalendarAppointmentRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize()
    {
        return true;
    }

    public function rules()
    {
        return [
            // Case 1: Public booking
            'first_name'       => 'required_without:appointment_title|string|max:100',
            'last_name'        => 'required_without:appointment_title|string|max:100',
            'email'            => 'required_without:appointment_title|email',
            'phone'            => 'required_without:appointment_title|string|max:20',
            'start_time'       => 'required|date_format:Y-m-d H:i',
            'end_time'       => 'required|date_format:Y-m-d H:i',

            // Case 2: Internal booking
            'appointment_title'=> 'required_without:first_name|string|max:255',
            'team_member'      => 'nullable|integer|exists:tenant.employees,id',
            'contact_id'       => 'nullable|integer',
            'status'           => 'nullable|string|in:pending,confirmed,cancelled',

            'calendar_id'      => 'required|integer',
            'additional_info'  => 'nullable|string',
            'meeting_location'  => 'nullable|string|max:255',
            'meeting_url'       => 'nullable|url|max:255',
            'appointment_source' => 'nullable|string|max:255',
            'opportunity_id'     => 'nullable|integer',
            'reminder_enabled'   => 'nullable|boolean',
            'reminder_before_minutes' => 'nullable|integer',
            'user_timezone'    => 'nullable|string',
            'reminder_type'     => 'nullable|string',
            'person_address'   => 'nullable|string|max:255',
            'guest_list'   => ['nullable', 'array'],
            'guest_list.*' => ['email'],
            'appointment_color' => 'nullable|string',
            'meeting_platform' => 'nullable|in:google,zoom,teams,slack,custom',
            'google_event_id' => 'nullable|string',
            'outlook_meeting_id' => 'nullable|string',
        ];
    }
}

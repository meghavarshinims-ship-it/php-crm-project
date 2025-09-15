<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CalendarRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }
    protected function prepareForValidation()
    {
        if ($this->isMethod('POST') && $this->has('meeting_duration') && is_string($this->meeting_duration)) {            $value = strtolower(trim($this->meeting_duration));
            $minutes = 0;

            if (preg_match('/(\d+)\s*hour/', $value, $match)) {
                $minutes += ((int) $match[1]) * 60;
            }

            if (preg_match('/(\d+)\s*minute/', $value, $match)) {
                $minutes += (int) $match[1];
            }

            if ($minutes > 0) {
                $formatted = sprintf('%02d:%02d:00', intdiv($minutes, 60), $minutes % 60);

                $this->merge([
                    'meeting_duration' => $formatted, // e.g. "30 minutes" -> "00:30:00"
                ]);
            }
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $rules = [
            'name' => [
                'required',
                Rule::unique('tenant.calendars', 'name')->whereNull('deleted_at'),
            ],
            'description' => 'nullable|string',
            'team_member_id' => 'required|exists:users,id',
            'custom_url' => [
                'required',
                'string',
                'max:255',
                Rule::unique('tenant.calendars', 'custom_url')->whereNull('deleted_at'),
            ],
            'meeting_duration' => 'required|date_format:H:i:s', // e.g. 00:30:00
            'days_available'   => 'required|array|min:1',       // e.g. ["Mon","Tue"]
            'days_available.*' => 'in:Mon,Tue,Wed,Thu,Fri,Sat,Sun',
            'start_time' => 'required|date_format:H:i',
            'end_time'   => 'required|date_format:H:i|after:start_time',
        ];

        if ($this->isMethod('PUT')) {
            $rules['name'] = [
                'required',
                Rule::unique('tenant.calendars', 'name')
                    ->whereNull('deleted_at')
                    ->ignore($this->route('calendar')->id),
            ];

            $rules['custom_url'] = [
                'required',
                'string',
                'max:255',
                Rule::unique('tenant.calendars', 'custom_url')
                    ->whereNull('deleted_at')
                    ->ignore($this->route('calendar')->id),
            ];
        }

        return $rules;
    }
}

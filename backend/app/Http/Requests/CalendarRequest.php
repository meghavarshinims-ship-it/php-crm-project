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
        if ($this->has('meeting_duration') && is_string($this->meeting_duration)) {
            $value = strtolower(trim($this->meeting_duration));
            $minutes = 0;

            // If already in H:i:s format, keep it as is
            if (preg_match('/^\d{2}:\d{2}:\d{2}$/', $value)) {
                return;
            }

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
            'timezone_id' => 'nullable',
            'team_member_id' => 'required|exists:tenant.employees,id',
            'custom_url' => [
                'required',
                'string',
                'max:255',
                Rule::unique('tenant.calendars', 'custom_url')->whereNull('deleted_at'),
            ],
            'meeting_duration' => 'required|date_format:H:i:s',
            'weekly_availability' => 'required|array|min:1',
            'weekly_availability.*' => 'array|min:1',
            'weekly_availability.*.*.start_time' => 'required|date_format:H:i',
            'weekly_availability.*.*.end_time'   => 'required|date_format:H:i|after:weekly_availability.*.*.start_time',
            'widget_shape'    => 'nullable|string|max:50',
            'meeting_colour'  => 'nullable|string|max:50',
            'type'            => 'nullable|string|max:50',
            'logo'            => 'nullable|string|max:255',
            'slot_interval'            => 'nullable|string|max:255',
            'is_employee_default_calendar'            => 'nullable|boolean',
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

            unset($rules['meeting_duration']);
            unset($rules['weekly_availability']);
            unset($rules['weekly_availability.*']);
            unset($rules['weekly_availability.*.*.start_time']);
            unset($rules['weekly_availability.*.*.end_time']);
        }

        return $rules;
    }
}

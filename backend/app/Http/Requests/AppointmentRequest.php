<?php

namespace App\Http\Requests;

use App\Models\Tenant\Appointment;
use App\Models\Tenant\Employee;
use Illuminate\Validation\Validator;
use Carbon\Carbon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AppointmentRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            "contact_id" => [
                "required",
                Rule::exists("tenant.contacts", "id")->whereNull("deleted_at")
            ],
            "title" => [
                "required",
                "string"
            ],
            "description" => [
                "nullable"
            ],
            "date" => [
                "required",
                "date",
                "after_or_equal:today"
            ],
            "time" => [
                "required",
                "date_format:H:i"
            ],
            "location" => [
                "required",
                Rule::in([Appointment::LOCATION_ONLINE, Appointment::LOCATION_OFFLINE])
            ],
            "meeting_link" => [
                "nullable",
                "url"
            ]
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $date = $this->input('date');
            $time = $this->input('time');

            if ($date && $time) {
                $appointmentDateTime = Carbon::createFromFormat('Y-m-d H:i', $date . ' ' . $time);

                if ($appointmentDateTime->isPast()) {
                    $validator->errors()->add('time', 'The appointment time must be in the future.');
                }
            }
        });
    }

    public function getAppointmentPayload()
    {
        $user = $this->user();
        $checkEmployee = (class_basename($user) == class_basename(Employee::class));

        return collect($this->validated())
            ->merge([
                "agent_id" => $checkEmployee ? $user->id : null,
            ])
            ->toArray();
    }
}

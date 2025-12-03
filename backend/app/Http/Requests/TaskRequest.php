<?php

namespace App\Http\Requests;

use App\Models\Tenant\Employee;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TaskRequest extends FormRequest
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
                // "required_without:opportunity_id",
                "nullable",
                Rule::exists("tenant.contacts", "id")->whereNull("deleted_at")
            ],
            "opportunity_id" => [
                // "required_without:contact_id",
                "nullable",
                Rule::exists("tenant.opportunities", "id")->whereNull("deleted_at")
            ],
            "title" => [
                "required",
            ],
            "description" => [
                "required",
            ],
            "start_date" => [
                "nullable",
                "date",
            ],
            "due_date" => [
                "nullable",
                "date",
            ],
            "assigned_to" => [
                "nullable",
                Rule::exists("tenant.employees", "id")->whereNull("deleted_at")
            ],
            "due_time" => [
                "nullable",
                "date_format:H:i"
            ],
            'status'      => 'nullable|in:todo,in_progress,done',
            'priority'    => 'nullable|in:high,medium,low',
             "appointment_start_time" => [
                "nullable",
                "date_format:Y-m-d H:i",
                "before_or_equal:appointment_end_time"
            ],
            "appointment_end_time" => [
                "nullable",
                "date_format:Y-m-d H:i",
                "after_or_equal:appointment_start_time"
            ],
            'start_time' => ['nullable','date_format:H:i'],
            'end_time' => ['nullable','date_format:H:i'],
            'appointment_id' => ['nullable','integer'],
            "attachments.*" => [
                "nullable",
                'file',
                'max:266240'
            ]
        ];
    }

    public function getTaskPayload()
    {
        $user = $this->user();
        $checkEmployee = (class_basename($user) == class_basename(Employee::class));

        return collect($this->validated())
            ->except([
                "attachments"
            ])
            ->merge([
                "agent_id" => $checkEmployee ? $user->id : null,
            ])
            ->toArray();
    }
}

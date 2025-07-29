<?php

namespace App\Http\Requests;

use App\Models\Tenant\Employee;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class EmailLogRequest extends FormRequest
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
            "to_email" => [
                "required",
                "email:rfc,dns",
            ],
            'subject' => ["nullable", "string"],
            'body' => ["nullable", "string"],
            'cc' => ["nullable", "array"],
            'cc.*' => "email:rfc,dns",
            'bcc' => ["nullable", "array"],
            'bcc.*' => "email:rfc,dns",
            "attachments.*" => [
                'nullable',
                'file',
                'max:2048'
            ]
        ];
    }

    public function getEmailLogPayload()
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

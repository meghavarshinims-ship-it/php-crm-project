<?php

namespace App\Http\Requests;

use App\Models\Tenant\Employee;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;

class NotificationTriggerRequest extends FormRequest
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
     */
    public function rules(): array
    {
        return [
            'column_name' => 'nullable|string|max:191',
            'notification_title' => 'nullable|string|max:255',
            'notification_description' => 'nullable|string',
            'sent_type' => 'nullable|string|max:191',
            'recursive' => 'nullable|boolean',
            'employee_id' => [
                'nullable',
                'integer',
                Rule::exists(Employee::class, 'id')
            ],
            'days' => 'nullable|integer',
            'record_status' => 'nullable|integer|in:0,1',
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'employee_id.exists' => 'The selected employee does not exist in the tenant database.',
            'employee_id.integer' => 'Employee ID must be a valid number.',
            'record_status.in' => 'Record status must be either 0 (Inactive) or 1 (Active).',
        ];
    }

    /**
     * Handle a failed validation attempt.
     */
    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => 'Validation failed.',
            'errors' => $validator->errors(),
        ], 422));
    }
}

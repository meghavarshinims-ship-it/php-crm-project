<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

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
            'sent_type' => 'nullable|string|max:191',
            'recursive' => 'nullable|boolean',
            'employee_id' => 'nullable|integer|exists:employees,id',
            'days' => 'nullable|integer',
            'record_status' => 'nullable|integer|in:0,1',
        ];
    }
}

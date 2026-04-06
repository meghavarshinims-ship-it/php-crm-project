<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReportScheduleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'report_name' => ['required', 'string', 'max:255'],
            'report_type' => ['required', 'string', Rule::in(['opportunity'])],
            'duration_type' => ['required', 'string', Rule::in(['daily', 'weekly', 'monthly', 'yearly'])],
            'send_via' => ['required', 'string', Rule::in(['email', 'notification', 'both'])],
            'recipients' => ['required', 'array'],
            'recipients.*' => ['integer'],
            'is_active' => ['boolean']
        ];
    }
}

<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class EmailCampaignRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'subject' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'type' => ['required', Rule::in(['email_campaign', 'workflow', 'bulk_action'])],
            'template_id' => [
                'required',
                Rule::exists('tenant.email_templates', 'id')
            ],
            'recipient_criteria' => ['nullable', 'array'],
            'scheduled_at' => ['nullable', 'date', 'after:now'],
        ];

        if ($this->isMethod('PUT')) {
            $rules['template_id'] = [
                'sometimes',
                Rule::exists('tenant.email_templates', 'id')
            ];
        }

        return $rules;
    }
}
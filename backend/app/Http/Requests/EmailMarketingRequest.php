<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class EmailMarketingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $nameStatusRules = $this->isMethod('post') ? ['required'] : ['nullable'];
        
        return [
            'name' => array_merge($nameStatusRules, ['string', 'max:255']),
            'status' => array_merge($nameStatusRules, [Rule::in(['draft', 'opened', 'paused', 'completed'])]),
            'is_active' => ['nullable', 'boolean'],
            'profile_id' => ['nullable', 'integer'],
            'timezone_id' => ['required', 'integer'],
            'outside_timezone' => ['nullable', 'boolean'],
            'mon' => ['nullable', 'boolean'],
            'tue' => ['nullable', 'boolean'],
            'wed' => ['nullable', 'boolean'],
            'thu' => ['nullable', 'boolean'],
            'fri' => ['nullable', 'boolean'],
            'sat' => ['nullable', 'boolean'],
            'sun' => ['nullable', 'boolean'],
            'daily_start_time' => ['nullable', 'date_format:H:i:s'],
            'daily_end_time' => ['nullable', 'date_format:H:i:s', 'after:daily_start_time'],
            'campaign_start_date' => ['nullable', 'date'],
            'campaign_end_date' => ['nullable', 'date', 'after_or_equal:campaign_start_date'],
            'max_emails_per_day' => ['nullable', 'integer', 'min:0'],
            'max_new_leads_per_day' => ['nullable', 'integer', 'min:0'],
            'record_status' => ['nullable', 'integer'],
        ];
    }

    public function messages(): array
    {
        return [
            'daily_end_time.after' => __('validation.after', ['attribute' => 'daily_end_time', 'date' => 'daily_start_time']),
            'campaign_end_date.after_or_equal' => __('validation.after_or_equal', ['attribute' => 'campaign_end_date', 'date' => 'campaign_start_date']),
        ];
    }
}

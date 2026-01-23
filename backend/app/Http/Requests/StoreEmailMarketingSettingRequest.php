<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class StoreEmailMarketingSettingRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Handle a failed validation attempt
     */
    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(
            response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422)
        );
    }

    /**
     * Get the validation rules that apply to the request
     */
    public function rules(): array
    {
        $isPost = $this->isMethod('post');
        
        // Get the current model instance from route parameter if it exists
        $model = $this->route('emailMarketingSetting');
        $ignoreId = $model ? $model->id : null;
        
        $emailMarketingIdRule = [
            'required',
            'integer',
            'exists:tenant.email_marketing,id',
        ];
        
        // Only apply unique constraint for POST requests
        if ($isPost) {
            $emailMarketingIdRule[] = Rule::unique('tenant.email_marketing_settings', 'email_marketing_id');
        }
        
        return [
            'email_marketing_id' => $emailMarketingIdRule,
            'esp_provider' => 'nullable|string|max:50',
            'credentials' => 'nullable|json',
            'sending_email_accounts_tags' => 'nullable|json',
            'lead_prioritization' => $isPost ? 'required|integer|between:0,100' : 'nullable|integer|between:0,100',
            'variation_selection_mode' => $isPost ? 'required|in:match_initial,round_robin' : 'nullable|in:match_initial,round_robin',
            'esp_matching' => $isPost ? 'required|boolean' : 'nullable|boolean',
            'opportunity_value' => 'nullable|numeric|min:0',
            'stop_on_reply' => $isPost ? 'required|boolean' : 'nullable|boolean',
            'continue_on_ooo' => $isPost ? 'required|boolean' : 'nullable|boolean',
            'stop_domain_on_reply' => $isPost ? 'required|boolean' : 'nullable|boolean',
            'open_tracking' => $isPost ? 'required|boolean' : 'nullable|boolean',
            'unsubscribe_link' => $isPost ? 'required|boolean' : 'nullable|boolean',
            'send_as_plain_text' => $isPost ? 'required|boolean' : 'nullable|boolean',
            'send_to_risky' => $isPost ? 'required|boolean' : 'nullable|boolean',
            'auto_pause_bounce' => $isPost ? 'required|boolean' : 'nullable|boolean',
            'bounce_pause_threshold' => 'nullable|numeric|between:0,100',
            'fallback_deleted' => $isPost ? 'required|boolean' : 'nullable|boolean',
            'fallback_errored' => $isPost ? 'required|boolean' : 'nullable|boolean',
        ];
    }

    /**
     * Get custom messages for validator errors
     */
    public function messages(): array
    {
        return [
            'email_marketing_id.required' => 'Email marketing campaign ID is required',
            'email_marketing_id.exists' => 'The selected email marketing campaign does not exist',
            'email_marketing_id.unique' => 'A setting for this email marketing campaign already exists',
            'lead_prioritization.between' => 'Lead prioritization must be between 0 and 100',
            'variation_selection_mode.in' => 'Variation selection mode must be either match_initial or round_robin',
            'bounce_pause_threshold.between' => 'Bounce pause threshold must be between 0 and 100',
        ];
    }

    /**
     * Get custom attribute names
     */
    public function attributes(): array
    {
        return [
            'email_marketing_id' => 'Email Marketing Campaign',
            'esp_provider' => 'Email Service Provider',
            'lead_prioritization' => 'Lead Prioritization Level',
            'variation_selection_mode' => 'Variation Selection Mode',
            'esp_matching' => 'ESP Matching',
            'stop_on_reply' => 'Stop on Reply',
            'continue_on_ooo' => 'Continue on Out of Office',
            'stop_domain_on_reply' => 'Stop Domain on Reply',
            'open_tracking' => 'Open Tracking',
            'unsubscribe_link' => 'Unsubscribe Link',
            'send_as_plain_text' => 'Send as Plain Text',
            'send_to_risky' => 'Send to Risky Recipients',
            'auto_pause_bounce' => 'Auto Pause on Bounce',
            'bounce_pause_threshold' => 'Bounce Pause Threshold',
            'fallback_deleted' => 'Fallback Deleted',
            'fallback_errored' => 'Fallback Errored',
        ];
    }
}

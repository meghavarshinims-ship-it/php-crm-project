<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Models\Tenant\EmailTemplate;
use App\Models\Tenant\EmailSequence;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;
use App\Models\Tenant\WhatsAppTemplate;
use App\Models\Tenant\Tag;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Integration;
use App\Models\Tenant\EmailSequencesStep;
use Illuminate\Support\Facades\Auth;

class EmailSequencesStepRequest extends FormRequest
{
    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        if (is_string($this->email_settings)) {
            $this->merge([
                'email_settings' => json_decode($this->email_settings, true),
            ]);
        }
        if (is_string($this->content_setting)) {
            $this->merge([
                'content_setting' => json_decode($this->content_setting, true),
            ]);
        }
    }
    public function authorize(): bool
    {
        // Allow all authenticated users (customize if needed)
        return true;
    }

    public function rules(): array
    {
        $rules = [
            'system_type' => 'required|in:Automated,Manual',
            'content_type' => 'required|in:SMS,Email,LinkedIn Connect,LinkedIn Message,(Manual) Task,(Manual) Phone call,Whatsapp',
            'template_type' => 'required|in:New Template,New from Existing,Manage Templates',

            // Template validation (tenant-safe)
            'template_id' => ['nullable', Rule::exists(EmailTemplate::class, 'id')],
            'whatsapp_template_id' => ['nullable', Rule::exists(WhatsAppTemplate::class, 'id')],

            // Tag validation - Allow Array
            'tag_id' => ['nullable', 'array'],
            'tag_id.*' => ['integer', Rule::exists(Tag::class, 'id')],
            'sequences_id' => ['required', Rule::exists(EmailSequence::class, 'id')],

            'action_name' => 'nullable|string|max:150',
            'from_name' => 'nullable|string|max:150',
            'from_email' => 'nullable|email|max:150',
            'email_settings' => 'nullable|array',
            'email_settings.*.email' => [
                'nullable',
                'email:rfc',
                function ($attribute, $value, $fail) {
                    $user = Auth::user();
                    $checkIntegration = Integration::whereIn('account_identifier', ['email'])
                        ->where('master_id', $user?->id)
                        ->where('connected_account', $value)
                        ->first();

                    if (!$checkIntegration) {
                        $fail("The email {$value} is not connected in your integrations.");
                    }
                }
            ],
            'email_settings.*.limit' => 'nullable|integer|min:1',
            'content_setting' => 'nullable|array',
            'content_setting.content_id' => 'nullable|array',
            'content_setting.content_id.*' =>  ['integer', Rule::exists(Contact::class, 'id')],
            'content_setting.value' => 'nullable',
            'content_setting.model' => 'nullable',
            'content_setting.submodel' => 'nullable',
            'cc' => 'nullable|string|max:255',
            'bcc' => 'nullable|string|max:255',
            'subject' => 'nullable|string|max:255',
            'content_tags' => 'nullable|string',
            'step_type' => 'nullable|string|max:50',
            'wait_for' => 'nullable|string|max:50',
            'wait_for_duration' => 'nullable|numeric|regex:/^\d+(\.\d{1,2})?$/',
            'execution_time' => 'nullable|date_format:H:i',
            'step_order' => 'nullable|integer|min:1',
            'sent_limit' => 'nullable|integer|min:0',
            'content' => 'nullable|string',
            'reply' => 'nullable|array',
            'reply.type' => 'nullable|string|in:Contains Keyword,Exact Match,Regex Pattern',
            'reply.value' => 'nullable|array', // e.g., ['positive', 'negative']
            'EmailSequencesStep_id' => ['nullable', Rule::exists(EmailSequencesStep::class, 'id')],
        ];

        // ✅ If updating, make required fields optional
        if ($this->isMethod('PUT') || $this->isMethod('PATCH')) {
            foreach ($rules as $key => &$rule) {
                if (is_string($rule)) {
                    $rule = str_replace('required|', 'sometimes|', $rule);
                } elseif (is_array($rule)) {
                    // Remove 'required' and replace with 'sometimes'
                    $rule = array_filter($rule, fn($r) => $r !== 'required');
                    array_unshift($rule, 'sometimes');
                }
            }
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            // General validation messages
            'system_type.required' => 'System type is required.',
            'content_type.required' => 'Content type is required.',
            'template_type.required' => 'Template type is required.',
            'execution_time.date_format' => 'Execution time must be in HH:MM format.',

            // Template validation messages
            'template_id.exists' => 'The selected email template does not exist in this tenant.',

            // ✅ Sequence validation messages
            'sequences_id.required' => 'Sequence ID is required.',
            'sequences_id.exists' => 'The selected email sequence does not exist in this tenant.',

            // Custom Content Setting messages
            'content_setting.content_id.array' => 'The content ID list must be an array.',
            'content_setting.content_id.*.integer' => 'Each content ID must be a valid number.',
            'content_setting.content_id.*.exists' => 'One or more of the selected content IDs are invalid or do not exist in the system.',
        ];
    }
    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => 'Validation failed.',
            'errors' => $validator->errors(),
        ], 422));
    }
}

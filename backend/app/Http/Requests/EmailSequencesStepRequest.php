<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Models\Tenant\EmailTemplate;
use App\Models\Tenant\EmailSequence;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;

class EmailSequencesStepRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Allow all authenticated users
        return true;
    }

    public function rules(): array
    {
        $rules = [
            'system_type' => 'required|in:Automated,Manual',
            'content_type' => 'required|in:SMS,Email,LinkedIn Connect,LinkedIn Message,(Manual) Task,(Manual) Phone call',
            'template_type' => 'required|in:New Template,New from Existing,Manage Templates',

            // Template validation
            'template_id' => ['nullable', Rule::exists(EmailTemplate::class, 'id')],

            // Sequence must exist and be required
            'sequences_id' => ['required', Rule::exists(EmailSequence::class, 'id')],

            'action_name' => 'nullable|string|max:150',
            'from_name' => 'nullable|string|max:150',
            'from_email' => 'nullable|email|max:150',
            'cc' => 'nullable|string|max:255',
            'bcc' => 'nullable|string|max:255',
            'subject' => 'nullable|string|max:255',
            'content_tags' => 'nullable|string',
            'step_type' => 'nullable|string|max:50',
            'wait_for' => 'nullable|string|max:50',
            'wait_for_duration' => 'nullable|numeric|regex:/^\d+(\.\d{1,2})?$/',
            'execution_time' => 'nullable|date_format:H:i',
            'step_order' => 'nullable|integer|min:1',
        ];

        // Make required fields optional for update
        if ($this->isMethod('PUT') || $this->isMethod('PATCH')) {
            foreach ($rules as $key => &$rule) {
                if (is_string($rule)) {
                    $rule = str_replace('required|', 'sometimes|', $rule);
                } elseif (is_array($rule)) {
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
            'system_type.required' => 'System type is required.',
            'content_type.required' => 'Content type is required.',
            'template_type.required' => 'Template type is required.',
            'execution_time.date_format' => 'Execution time must be in HH:MM format.',
            'template_id.exists' => 'The selected email template does not exist in this tenant.',
            'sequences_id.required' => 'Sequence ID is required.',
            'sequences_id.exists' => 'The selected email sequence does not exist in this tenant.',
        ];
    }

    /**
     * Custom validation to ensure the parent sequence is active (publish_at = 1)
     */
    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            // Get the sequence ID from the request
            $sequenceId = $this->input('sequences_id');

            // Only check if sequences_id is present
            if ($sequenceId) {
                // Use `EmailSequence::find()` instead of exists, because exists only checks DB
                $sequence = \App\Models\Tenant\EmailSequence::find($sequenceId);

                if ($sequence) {
                    if (!$sequence->publish_at) {
                        // Add a validation error manually
                        $validator->errors()->add(
                            'sequences_id',
                            'Cannot create or update step: the email sequence is not active (publish_at = 0).'
                        );
                    }
                }
            }
        });
    }

    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => 'Validation failed.',
            'errors'  => $validator->errors(),
        ], 422));
    }
}

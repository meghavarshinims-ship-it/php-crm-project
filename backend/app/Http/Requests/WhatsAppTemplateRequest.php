<?php

namespace App\Http\Requests;

use App\Models\Tenant\WhatsAppTemplate;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;

class WhatsAppTemplateRequest extends FormRequest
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
        $rules = [
            'name' => [
                'required',
                'string',
                'max:512',
                'regex:/^[a-z0-9_]+$/',
                'unique:tenant.whatsapp_templates,name'
            ],
            'language' => 'string',
            'category' => 'required|in:MARKETING,UTILITY,AUTHENTICATION',
            'components' => 'required|array|min:1',
            
            // Component validation
            'components.*.type' => 'required|in:HEADER,BODY,FOOTER,BUTTONS',
            
            // Header component validation
            'components.*.format' => 'sometimes|in:TEXT,IMAGE,VIDEO,DOCUMENT',
            'components.*.text' => 'sometimes|string',
            
            // Buttons component validation
            'components.*.buttons' => 'sometimes|array',
            'components.*.buttons.*.type' => 'sometimes|in:URL,PHONE_NUMBER,QUICK_REPLY,COPY_CODE',
            'components.*.buttons.*.text' => 'sometimes|string',
            'components.*.buttons.*.url' => 'sometimes|url',
            'components.*.buttons.*.phone_number' => 'sometimes|string',
            
            // Example data validation
            'components.*.example' => 'sometimes|array',
            'components.*.example.body_text' => 'sometimes|array',
        ];

        // For update requests, make name unique except for current template
        if ($this->isMethod('PUT') || $this->isMethod('PATCH')) {
            $templateId = $this->route('template')?->id;
            $rules['name'][4] = 'unique:whatsapp_templates,name,' . $templateId;
        }

        return $rules;
    }

    /**
     * Get custom validation messages.
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Template name is required',
            'name.regex' => 'Template name can only contain lowercase letters, numbers, and underscores',
            'name.unique' => 'Template name already exists',
            'name.max' => 'Template name cannot exceed 512 characters',
            'category.required' => 'Category is required',
            'category.in' => 'Category must be one of: MARKETING, UTILITY, AUTHENTICATION',
            'components.required' => 'Components are required',
            'components.array' => 'Components must be an array',
            'components.min' => 'At least one component is required',
            'components.*.type.required' => 'Component type is required',
            'components.*.type.in' => 'Component type must be one of: HEADER, BODY, FOOTER, BUTTONS',
            'components.*.format.in' => 'Header format must be one of: TEXT, IMAGE, VIDEO, DOCUMENT',
            'components.*.buttons.*.type.in' => 'Button type must be one of: URL, PHONE_NUMBER, QUICK_REPLY, COPY_CODE',
            'components.*.buttons.*.url.url' => 'Button URL must be a valid URL',
        ];
    }

    /**
     * Get custom attributes for validator errors.
     */
    public function attributes(): array
    {
        return [
            'name' => 'template name',
            'category' => 'template category',
            'components' => 'template components',
            'language' => 'template language',
        ];
    }

    /**
     * Handle a failed validation attempt.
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
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        // Set default language if not provided
        if (!$this->has('language')) {
            $this->merge(['language' => 'en_US']);
        }

        // Ensure components types are uppercase
        if ($this->has('components')) {
            $components = $this->input('components');
            foreach ($components as $index => $component) {
                if (isset($component['type'])) {
                    $components[$index]['type'] = strtoupper($component['type']);
                }
                
                // Ensure button types are uppercase
                if (isset($component['buttons'])) {
                    foreach ($component['buttons'] as $buttonIndex => $button) {
                        if (isset($button['type'])) {
                            $components[$index]['buttons'][$buttonIndex]['type'] = strtoupper($button['type']);
                        }
                    }
                }
            }
            $this->merge(['components' => $components]);
        }
    }

    /**
     * Configure the validator instance.
     */
    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $components = $this->input('components', []);
            
            foreach ($components as $index => $component) {
                // Validate HEADER component requirements
                if (isset($component['type']) && $component['type'] === 'HEADER') {
                    if (!isset($component['format'])) {
                        $validator->errors()->add("components.{$index}.format", 'Header component must have a format field');
                    }
                    
                    if (isset($component['format']) && $component['format'] === 'TEXT' && !isset($component['text'])) {
                        $validator->errors()->add("components.{$index}.text", 'Header component with TEXT format must have text field');
                    }
                }
                
                // Validate BODY component requirements
                if (isset($component['type']) && $component['type'] === 'BODY') {
                    if (!isset($component['text'])) {
                        $validator->errors()->add("components.{$index}.text", 'Body component must have text field');
                    }
                }
                
                // Validate BUTTONS component requirements
                if (isset($component['type']) && $component['type'] === 'BUTTONS') {
                    if (!isset($component['buttons']) || !is_array($component['buttons']) || empty($component['buttons'])) {
                        $validator->errors()->add("components.{$index}.buttons", 'Buttons component must have at least one button');
                    }
                }
            }
        });
    }
}
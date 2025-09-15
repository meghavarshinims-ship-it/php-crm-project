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
        return [
            'name' => ['required', 'string', 'max:255', 'regex:/^[a-z0-9_]+$/'],
            'language' => ['required', 'string', 'max:10'],
            'category' => ['required', 'in:' . implode(',', WhatsAppTemplate::CATEGORIES)],
            'components' => ['required', 'array', 'min:1'],
            'components.*.type' => ['required', 'in:HEADER,BODY,FOOTER,BUTTONS'],
            'components.*.format' => ['required_if:components.*.type,HEADER', 'in:TEXT,IMAGE,VIDEO,DOCUMENT,LOCATION'],
            'components.*.text' => ['required_if:components.*.type,BODY,FOOTER', 'string'],
            'components.*.example.header_text.*' => ['string'],
           // 'components.*.example.header_handle.*' => ['file', 'max:16384'], // 16MB for videos
            'components.*.example.body_text.*' => ['string'],
            'components.*.buttons' => ['required_if:components.*.type,BUTTONS', 'array'],
            'components.*.buttons.*.type' => ['required_if:components.*.type,BUTTONS', 'in:QUICK_REPLY,PHONE_NUMBER,URL'],
            'components.*.buttons.*.text' => ['required_if:components.*.type,BUTTONS', 'string', 'max:25'],
            'components.*.buttons.*.phone_number' => ['required_if:components.*.buttons.*.type,PHONE_NUMBER', 'string'],
            'components.*.buttons.*.url' => ['required_if:components.*.buttons.*.type,URL', 'url'],
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'name.regex' => 'Template name must contain only lowercase letters, numbers, and underscores.',
            'components.*.example.header_handle.*.max' => 'File size must not exceed 16MB.',
        ];
    }

    /**
     * Get custom attributes for validator errors.
     */
    public function attributes(): array
    {
        return [
            'name' => 'template name',
            'language' => 'language',
            'category' => 'category',
            'components' => 'components',
        ];
    }

    /**
     * Handle a failed validation attempt.
     */
    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(response()->json([
            'code' => 422,
            'message' => 'Validation failed',
            'data' => [
                'errors' => $validator->errors()
            ]
        ], 422));
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        $this->trimStringValues();
        $this->convertFormDataToNestedArrays();
    }

    /**
     * Trim all string values recursively
     */
    private function trimStringValues(): void
    {
        $this->merge($this->recursiveTrim($this->all()));
    }

    /**
     * Recursively trim string values
     */
    private function recursiveTrim($data)
    {
        if (is_array($data)) {
            return array_map([$this, 'recursiveTrim'], $data);
        } elseif (is_string($data)) {
            return trim($data);
        }
        return $data;
    }

    /**
     * Convert form data format to nested arrays
     */
    private function convertFormDataToNestedArrays(): void
    {
        $data = $this->all();
        $converted = [];

        foreach ($data as $key => $value) {
            if (str_contains($key, '[')) {
                $this->setNestedValue($converted, $key, $value);
            } else {
                $converted[$key] = $value;
            }
        }

        $this->replace($converted);
    }

    /**
     * Set nested array value using dot notation key
     */
    private function setNestedValue(array &$array, string $key, $value): void
    {
        // Convert array notation to dot notation
        $key = preg_replace('/\[(\w+)\]/', '.$1', $key);
        $key = preg_replace('/^\./', '', $key);
        
        $keys = explode('.', $key);
        $current = &$array;

        foreach ($keys as $k) {
            if (!isset($current[$k]) || !is_array($current[$k])) {
                $current[$k] = [];
            }
            $current = &$current[$k];
        }

        $current = $value;
    }
}
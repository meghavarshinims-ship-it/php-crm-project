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
            'name' => ['required', 'string', 'max:512', 'regex:/^[a-z0-9_]+$/'],
            'language' => ['required', 'string', 'max:10'],
            'category' => ['required', 'string', 'in:AUTHENTICATION,MARKETING,UTILITY'],
            'components' => ['required', 'array', 'min:1'],
            'components.*.type' => ['required', 'string', 'in:HEADER,BODY,FOOTER,BUTTONS'],
            'components.*.format' => ['nullable', 'string', 'in:TEXT,IMAGE,VIDEO,DOCUMENT,LOCATION'],
            'components.*.text' => ['required_if:components.*.type,BODY,FOOTER', 'string'],
            
            // Image/Video/Document header validation
            'components.*.example.header_handle.*' => [
                'required_if:components.*.format,IMAGE,VIDEO,DOCUMENT',
                function ($attribute, $value, $fail) {
                    $componentIndex = explode('.', $attribute)[1];
                    $format = request()->input("components.{$componentIndex}.format");
                    
                    // Only apply file validation for media formats
                    if (in_array($format, ['IMAGE', 'VIDEO', 'DOCUMENT'])) {
                        if (!is_file($value)) {
                            $fail('The field must be a file.');
                            return;
                        }
                        
                        // File size validation
                        // if ($value->getSize() > 16384 * 1024) {
                        //     $fail('File size must not exceed 16MB.');
                        //     return;
                        // }
                        $maxBytes = 16 * 1024 * 1024;
                        if ($value->getSize() > $maxBytes) {
                            $fail('File size must not exceed 16MB.');
                            return;
                        }
                        
                        // Format-specific validation
                        if ($format === 'IMAGE') {
                            if (!in_array($value->getClientOriginalExtension(), ['jpg', 'jpeg', 'png'])) {
                                $fail('The image must be jpg, jpeg, or png format.');
                            }
                        } elseif ($format === 'VIDEO') {
                            if (!in_array($value->getClientOriginalExtension(), ['mp4'])) {
                                $fail('The video must be mp4 format.');
                            }
                        } elseif ($format === 'DOCUMENT') {
                            if (!in_array($value->getClientOriginalExtension(), ['pdf'])) {
                                $fail('The document must be pdf format.');
                            }
                        }
                    } elseif ($format === 'LOCATION') {
                        // For location format, validate it's an array with required location fields
                        if (!is_array($value)) {
                            $fail('Location data must be an array.');
                            return;
                        }
                        
                        $requiredFields = ['latitude', 'longitude', 'name', 'address'];
                        foreach ($requiredFields as $field) {
                            if (!isset($value[$field])) {
                                $fail("Location data must include {$field}.");
                                return;
                            }
                        }
                        
                        // Validate latitude and longitude ranges
                        if (!is_numeric($value['latitude']) || $value['latitude'] < -90 || $value['latitude'] > 90) {
                            $fail('Latitude must be between -90 and 90.');
                        }
                        if (!is_numeric($value['longitude']) || $value['longitude'] < -180 || $value['longitude'] > 180) {
                            $fail('Longitude must be between -180 and 180.');
                        }
                    }
                }
            ],
            
            // Location header validation
            // 'components.*.example.header_handle.*.latitude' => ['required_if:components.*.format,LOCATION', 'numeric', 'between:-90,90'],
            // 'components.*.example.header_handle.*.longitude' => ['required_if:components.*.format,LOCATION', 'numeric', 'between:-180,180'],
            // 'components.*.example.header_handle.*.name' => ['required_if:components.*.format,LOCATION', 'string', 'max:255'],
            // 'components.*.example.header_handle.*.address' => ['required_if:components.*.format,LOCATION', 'string', 'max:255'],
            
            // Body text examples
            'components.*.example.body_text.*' => ['string'],
            
            // Buttons
            'components.*.buttons' => ['required_if:components.*.type,BUTTONS', 'array'],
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
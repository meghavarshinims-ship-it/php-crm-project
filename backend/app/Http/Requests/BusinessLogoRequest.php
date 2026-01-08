<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class BusinessLogoRequest extends FormRequest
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
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            "logo" => [
                'nullable',
                'file',
                'mimes:jpg,png',
                'max:2048'
            ],
            "remove_logo" => ["nullable", "boolean"],
            "favicon" => [
                'nullable',
                'file',
                'mimes:jpg,png,ico',
                'max:1024'
            ],
            "remove_favicon" => ["nullable", "boolean"],
        ];
    }

    public function withValidator(Validator $validator)
    {
        // If logo is present, require remove_logo
        $validator->sometimes('remove_logo', 'required', function ($input) {
            return !empty($input->logo);
        });
    }

    public function messages(): array
    {
        return [
            'remove_logo.required' => 'remove_logo is required when uploading a logo.',
        ];
    }
}

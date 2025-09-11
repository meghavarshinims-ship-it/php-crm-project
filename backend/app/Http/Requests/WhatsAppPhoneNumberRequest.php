<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class WhatsAppPhoneNumberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            'display_phone_number' => 'required|string',
        ];

        // For update/activate requests
        if ($this->isMethod('PUT') || $this->isMethod('PATCH')) {
            $rules = [
                'is_active' => 'required|boolean'
            ];
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'display_phone_number.required' => 'Phone number is required',
            'is_active.required' => 'Active status is required',
            'is_active.boolean' => 'Active status must be true or false'
        ];
    }
}
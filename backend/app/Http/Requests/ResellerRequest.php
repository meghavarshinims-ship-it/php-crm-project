<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ResellerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // ✅ Must return true or validation won't run
    }

    public function rules(): array
    {
        // Different rules depending on request method (POST or PUT)
    $rules = [
        'name' => 'required|string|max:255',
        'contact_person' => 'required|string|max:255',
        'phone_number' => 'required|string|max:20',
        'email' => 'required|email|unique:resellers,email',
        'reseller_logo' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
    ];

        if ($this->isMethod('PUT') || $this->isMethod('PATCH')) {
            $rules['email'] = 'required|email|unique:resellers,email,' . $this->route('id');
            $rules['password'] = 'nullable|min:6|confirmed';
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'name.required' => 'The reseller name is required.',
            'email.unique' => 'This email is already registered.',
            'password.confirmed' => 'Passwords do not match.',
        ];
    }
}

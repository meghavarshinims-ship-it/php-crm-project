<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CompanyRegistrationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:100|unique:companies,name',
            'email' => 'required|email|unique:companies,email|unique:users,email',
            'phone' => 'nullable|string|max:20',
            'country_code' => 'nullable',
            'address' => 'nullable|string|max:500',
            'password' => 'required|string|min:8|confirmed',
            'identifier' => 'required|string|alpha_dash|max:15|unique:companies,identifier',
            "crm_type" => [
                "required",
                "max:30"
            ]
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Company name is required',
            'email.required' => 'Email address is required',
            'email.unique' => 'This email is already registered',
            'password.required' => 'Password is required',
            'password.min' => 'Password must be at least 8 characters',
            'password.confirmed' => 'Password confirmation does not match',
        ];
    }
}

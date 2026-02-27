<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CompanyRegistrationRequest extends FormRequest
{
    public function rules()
    {
        return [
            'name' => 'required|string|max:255|unique:companies,name',
            'email' => 'required|email|unique:companies,email|unique:users,email|unique:employees,work_email',
            'phone' => 'required|string|max:20',
            'identifier' => 'required|string|unique:companies,identifier',
            'category_id' => 'nullable|exists:categories,id',
            'password' => 'required|string|min:8',
            // 'crm_type' => 'required|in:sales,service,marketing,complete',
                                  'logo' => 'nullable|image',

        ];
    }

    public function messages()
    {
        return [
            'name.required' => 'Company name is required',
            'name.unique' => 'Company name taken. Try a different one',
            'email.required' => 'Company email is required',
            'email.unique' => 'An account with this email already exists',
        ];
    }
}
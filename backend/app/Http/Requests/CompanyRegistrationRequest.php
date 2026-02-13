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
            'name.required' => 'Company Name is required',
            'name.unique' => 'This Company Name has already in use',
            'email.required' => 'Company Email is required',
            'email.unique' => 'This Company Email has already been taken',
        ];
    }
}
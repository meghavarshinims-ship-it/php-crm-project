<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CompanyRegistrationRequest extends FormRequest
{
    public function rules()
    {
        return [
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:companies,email',
            'phone' => 'required|string|max:20',
            'identifier' => 'required|string|unique:companies,identifier',
            'category_id' => 'nullable|exists:categories,id',
            'password' => 'required|string|min:8',
            // 'crm_type' => 'required|in:sales,service,marketing,complete',
                                  'logo' => 'nullable|image',

        ];
    }
}
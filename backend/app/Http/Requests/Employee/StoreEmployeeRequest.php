<?php

namespace App\Http\Requests\Employee;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreEmployeeRequest extends FormRequest
{
    public function authorize(): bool
    {
       // return true;
        // Only allow if user is authenticated
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            // Login Details
            'username' => ['required', 'string', 'unique:tenant.employees,username'],
            'password' => ['required', 'string', 'min:6'],

            // Personal Details
            'first_name' => ['required', 'string'],
            'last_name' => ['required', 'string'],
            'work_email' => ['required', 'email', 'unique:tenant.employees,work_email'],
            'personal_email' => ['required', 'email', 'unique:tenant.employees,personal_email'],
            'mobile_no' => ['required', 'string'],
            'work_phone_no' => ['nullable', 'string'],
            'country_id' => ['required', 'exists:tenant.countries,id'],
            'state_id' => ['required', 'exists:tenant.states,id'],
            'city' => ['required', 'string'],
            'address' => ['required', 'string'],
            'profile_picture' => ['nullable', 'image', 'max:2048'],
            'date_of_birth' => ['nullable', 'date'],

            // Work Details
            'job_title' => ['required', 'string'],
            'employee_roles' => ['nullable', 'array'],
            'employee_roles.*' => ['string'],

            // Pay Details
            'salary_type' => ['nullable', Rule::in(['Monthly', 'Hourly'])],
            'current_pay' => ['nullable', 'numeric'],
            'salary_effective_date' => ['nullable', 'date'],

            // Emergency Contact
            'emergency_first_name' => ['nullable', 'string'],
            'emergency_last_name' => ['nullable', 'string'],
            'emergency_relationship' => ['nullable', 'string'],
            'emergency_email' => ['nullable', 'email'],
            'emergency_mobile_no' => ['nullable', 'string'],
        ];
    }
}

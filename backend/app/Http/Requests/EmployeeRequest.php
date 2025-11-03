<?php

namespace App\Http\Requests;

use App\Models\Company;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class EmployeeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $employeeId = $this->route('id') ?? null;

        $rules = [
            // Login Details
            'username' => [
                'required',
                'string',
                'max:255',
                $employeeId
                    ? 'unique:tenant.employees,username,' . $employeeId
                    : 'unique:tenant.employees,username'
            ],
            'password' => [$employeeId ? 'nullable' : 'required', 'string', 'min:6'],

            // Personal Details
            'first_name' => 'nullable|string|max:255',
            'last_name' => 'nullable|string|max:255',
            'work_email' => [
                'required',
                'email',
                'max:255',
                $employeeId
                    ? 'unique:tenant.employees,work_email,' . $employeeId
                    : 'unique:tenant.employees,work_email',
                function ($attribute, $value, $fail) use ($employeeId) {
                    // 1️⃣ Check in current tenant
                    // $tenantEmployee = DB::connection('tenant')
                    //     ->table('employees')
                    //     ->where('work_email', $value)
                    //     ->when($employeeId, fn($q) => $q->where('id', '!=', $employeeId))
                    //     ->first();

                    // if ($tenantEmployee) {
                    //     $fail('This work email already exists in this tenant/company.');
                    //     return;
                    // }

                    // 2️⃣ Check in master employees (cross-tenant)
                    $masterEmployee = DB::connection('mysql')
                        ->table('employees')
                        ->where('work_email', $value)
                        ->when($employeeId, fn($q) => $q->where('tenant_employee_id', '!=', $employeeId))
                        ->first();

                    if ($masterEmployee) {
                        // Get the company name from master companies table
                        $company = DB::connection('mysql')
                            ->table('companies')
                            ->where('id', $masterEmployee->company_id)
                            ->first();

                        $companyName = $company->name ?? $company->name ?? 'another company';

                        $fail("This work email is already registered under Company: {$companyName}.");
                    }
                },
            ],
            'personal_email' => [
                'nullable',
                'email',
                'max:255',
                $employeeId
                    ? 'unique:tenant.employees,personal_email,' . $employeeId
                    : 'unique:tenant.employees,personal_email',
                function ($attribute, $value, $fail) use ($employeeId) {
                    if (!$value) return;

                    // 1️⃣ Tenant check
                    // $tenantEmployee = DB::connection('tenant')
                    //     ->table('employees')
                    //     ->where('personal_email', $value)
                    //     ->when($employeeId, fn($q) => $q->where('id', '!=', $employeeId))
                    //     ->first();

                    // if ($tenantEmployee) {
                    //     $fail('This personal email already exists in this tenant/company.');
                    //     return;
                    // }

                    // 2️⃣ Master check
                    $masterEmployee = DB::connection('mysql')
                        ->table('employees')
                        ->where('personal_email', $value)
                        ->when($employeeId, fn($q) => $q->where('tenant_employee_id', '!=', $employeeId))
                        ->first();

                    if ($masterEmployee) {
                        $company = DB::connection('mysql')
                            ->table('companies')
                            ->where('id', $masterEmployee->company_id)
                            ->first();

                        $companyName = $company->name ?? $company->name ?? 'another company';

                        $fail("This personal email is already registered under Company: {$companyName}.");
                    }
                },
            ],
            'mobile_no' => [
                'required',
                'string',
                'max:30',
                $employeeId
                    ? 'unique:tenant.employees,mobile_no,' . $employeeId
                    : 'unique:tenant.employees,mobile_no'
            ],
            'work_phone_no' => [
                'nullable',
                'string',
                'max:30',
                $employeeId
                    ? 'unique:tenant.employees,work_phone_no,' . $employeeId
                    : 'unique:tenant.employees,work_phone_no'
            ],
            'country_id' => 'nullable|exists:countries,id',
            'state_id' => 'nullable|exists:states,id',
            'city_id' => 'nullable|exists:cities,id',
            'address' => 'nullable|string|max:255',
            'profile_picture' => 'nullable|image|max:2048',
            'date_of_birth' => 'nullable|date',
            'profile_picture' => 'nullable|image|max:2048',

            // Work Details
            'job_title' => 'nullable|string|max:255',


            // Pay Details
            'salary_type' => ['nullable', Rule::in(['Monthly', 'Hourly'])],
            'current_pay' => 'nullable|numeric',
            'salary_effective_date' => 'nullable|date',

            // Emergency Contact
            'emergency_first_name' => 'nullable|string|max:255',
            'emergency_last_name' => 'nullable|string|max:255',
            'emergency_relationship' => 'nullable|string|max:255',
            'emergency_email' => 'nullable|email|max:255',
            'emergency_mobile_no' => 'nullable|string|max:30',
            'is_sales_agent' => 'nullable|integer|in:0,1',
            'is_supervisor' => 'nullable|integer|in:0,1'
        ];

        return $rules;
    }
}

<?php

namespace App\Http\Requests;

use App\Models\Tenant\Company;
use App\Models\Tenant\Employee;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\TenantUser;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BusinessProfileRequest extends FormRequest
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
        $company = Company::first();
        $employee = Employee::first();
        $masterCompany = $company?->masterCompany?->id;

        $rules = [
            "name" => ["nullable", "string"],
            "email" => ["nullable", "email:rfc,dns", Rule::unique("companies", "email")->ignore($company->company_id)],
            "phone" => ["nullable"],
            "address" => ["nullable", "string"],
            "friendly_business_name" => ["nullable", "string"],
            "business_website" => ["nullable", "url"],
            "business_niche" => ["nullable", "string"],
            "city_id" => ["nullable", Rule::exists("cities", "id")],
            "country_id" => ["nullable", Rule::exists("countries", "id")],
            "state_id" => ["nullable", Rule::exists("states", "id")],
            "timezone_id" => ["nullable", Rule::exists("timezones", "id")],
            "zip_code" => ["nullable", "string", "max:30"],
            "country_code" => ["nullable"],

            "first_name" => ["nullable", "string"],
            "last_name" => ["nullable", "string"],
            "work_email" => [
                "nullable", 
                "email:rfc,dns", 
                Rule::unique("tenant.employees", "work_email")->ignore($employee->id),
                function ($attribute, $value, $fail) use ($masterCompany) {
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
                        ->where("company_id", "!=", $masterCompany)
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
            "job_title" => ["nullable", "string"],
            "mobile_no" => [ "nullable", "string"],

            "business_type_id" => [
                "nullable",
                Rule::exists("business_types", "id")->whereNull("deleted_at")
            ],
            "business_industry_id" => [
                "nullable",
                Rule::exists("business_industries", "id")->whereNull("deleted_at")
            ],
            "business_registration_type_id" => [
                "nullable",
                Rule::exists("business_registration_types", "id")->whereNull("deleted_at")
            ],
            "business_registration_no" => [
                "nullable",
                "string"
            ],
            "is_business_not_registered" => [
                "nullable",
                "boolean"
            ],

            'business_regions' => ["nullable", "array"],
            'business_regions.*' => ["nullable", Rule::exists("business_regions", "id")->whereNull("deleted_at")],
        ];

        return $rules;
    }

    public function getEmployeePayload()
    {
        return collect($this->validated())
            ->only([
                "first_name",
                "last_name",
                "work_email",
                "job_title",
                "mobile_no",
            ])
            ->toArray();
    }

    public function getCompanyPayload()
    {
        return collect($this->validated())
            ->except([
                "first_name",
                "last_name",
                "work_email",
                "job_title",
                "mobile_no",
                "business_regions"
            ])
            ->toArray();
    }
}

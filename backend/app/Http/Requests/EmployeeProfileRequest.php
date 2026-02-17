<?php

namespace App\Http\Requests;

use App\Models\Tenant\Company;
use App\Models\Tenant\Employee;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class EmployeeProfileRequest extends FormRequest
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
        if ($this->employee_id) {
            $user = Employee::find($this->employee_id);
        } else {
            $user = $this->user();
        }

        $employeeId = $user->id;
        $company = Company::first();
        $masterCompany = $company?->masterCompany?->id;

        return [
            "first_name" => [
                "required",
                "string"
            ],
            "last_name" => [
                "nullable",
            ],
            "work_email" => [
                "nullable",
                "email:rfc,dns",
                Rule::unique("tenant.employees", "work_email")->ignore($user->id)->whereNull("deleted_at"),
                function ($attribute, $value, $fail) use ($employeeId, $masterCompany) {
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
            "personal_email" => [
                "nullable",
                "email:rfc,dns",
                Rule::unique("tenant.employees", "personal_email")->ignore($user->id)->whereNull("deleted_at"),
                function ($attribute, $value, $fail) use ($employeeId, $masterCompany) {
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
                        ->where("company_id", "!=", $masterCompany)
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
            "mobile_no" => [
                "nullable",
                "min:5",
                //'regex:/^\(\d{3}\) \d{3}-\d{4}$/',
            ],
            "work_phone_no" => [
                "nullable",
                "min:5",
                //'regex:/^\(\d{3}\) \d{3}-\d{4}$/',
            ],
            // "language_id" => ["nullable", Rule::exists("tenant.languages", "id")->whereNull("deleted_at")],
            "calendar_id" => ["nullable", Rule::exists("tenant.calendars", "id")->whereNull("deleted_at")],
            "current_password" => [
                "nullable",
                "max:30",
            ],
            "password" => ["nullable", "min:8", "max:30", "confirmed", "different:current_password"],
            "is_signature_enabled" => ["nullable", "boolean"],
            "is_signature_quoted" => ["nullable", "boolean"],
            "signature_description" => [
                "nullable",
                "string"
            ],
            "signature" => [
                'nullable',
                'file',
                'mimes:jpg,png',
                'max:2048'
            ],
            "profile_picture" => [
                'nullable',
                'file',
                'mimes:jpg,png',
                'max:2048'
            ],
            "remove_signature" => ["nullable", "boolean"],
            "remove_profile_picture" => ["nullable", "boolean"],
            "timezone_id" => ["nullable", Rule::exists("timezones", "id")],
            "country_code" => ["nullable"]
        ];
    }

    public function withValidator(Validator $validator)
    {
        // password ↔ current_password logic
        $validator->sometimes('current_password', 'required', function ($input) {
            return !empty($input->password);
        });

        $validator->sometimes('password', 'required', function ($input) {
            return !empty($input->current_password);
        });

        // If profile_picture is present, require remove_profile_picture
        $validator->sometimes('remove_profile_picture', 'required', function ($input) {
            return !empty($input->profile_picture);
        });

        // If signature is present, require remove_signature
        $validator->sometimes('remove_signature', 'required', function ($input) {
            return !empty($input->signature);
        });

        // 🔒 Check if new password is same as current
        $validator->after(function ($validator) {
            $input = $this->input();

            if (!empty($input['password']) && !empty($input['current_password'])) {
                $user = $this->user();

                // 1️⃣ Check if provided current_password is correct
                if (!empty($input['current_password']) && !Hash::check($input['current_password'], $user->password)) {
                    $validator->errors()->add('current_password', 'The current password is incorrect.');
                }

                if (Hash::check($input['password'], $user->password)) {
                    $validator->errors()->add('password', 'New password cannot be the same as the old password.');
                }
            }
        });
    }

    public function messages(): array
    {
        return [
            'remove_profile_picture.required' => 'remove_profile_picture is required when uploading a profile picture.',
            'remove_signature.required' => 'remove_signature is required when uploading a signature.',
        ];
    }

    public function getProfilePayload()
    {
        if ($this->password) {
            $data = [
                "password" => Hash::make($this->password)
            ];
        } else {
            $data = [];
        }

        $data["first_name"] = ucfirst(($this->first_name));
        //$data["first_name"] = ucfirst(strtolower($this->first_name));

        return collect($this->validated())
            ->except([
                "first_name",
                "profile_picture",
                "signature",
                "remove_profile_picture",
                "remove_signature"
            ])
            ->merge($data)
            ->toArray();
    }
}

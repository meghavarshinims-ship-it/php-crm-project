<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Models\Tenant\Company as TenantCompany;
use App\Models\Company as MasterCompany;
use App\Models\User as MasterUser;

class CompanyProfileRequest extends FormRequest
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
        $ignoreCompanyId = null;
        $ignoreUserId = null;

        // Determine current master company and its primary user to ignore in unique checks
        if ($this->filled('email')) {
            $tenantCompany = TenantCompany::query()->first();
            if ($tenantCompany) {
                $masterCompany = MasterCompany::find($tenantCompany->company_id);
                if ($masterCompany) {
                    $ignoreCompanyId = $masterCompany->id;
                    $masterUser = MasterUser::where('email', $masterCompany->email)->first();
                    if ($masterUser) {
                        $ignoreUserId = $masterUser->id;
                    }
                }
            }
        }

        return [
            // Company fields (optional)
            'name' => 'sometimes|string|max:255',
            'email' => [
                'sometimes',
                'email',
                Rule::unique('companies', 'email')->ignore($ignoreCompanyId),
                Rule::unique('users', 'email')->ignore($ignoreUserId),
            ],
            'phone' => 'sometimes|nullable|string|max:20',

            // Password change
            'current_password' => 'required_with:password|string',
            'password' => 'sometimes|string|min:8|confirmed',
        ];
    }

    public function messages(): array
    {
        return [
            'current_password.required_with' => 'Current password is required when changing password',
            'password.min' => 'Password must be at least 8 characters',
            'password.confirmed' => 'Password confirmation does not match',
        ];
    }
}

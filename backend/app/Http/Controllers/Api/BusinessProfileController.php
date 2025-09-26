<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BusinessLogoRequest;
use App\Http\Requests\BusinessProfileRequest;
use Illuminate\Support\Facades\Storage;
use Illuminate\Http\UploadedFile;
use App\Http\Resources\EmployeeResource;
use App\Http\Resources\TenantCompanyResource;
use App\Models\Company as MasterCompany;
use App\Models\Tenant\Company;
use App\Models\Tenant\Employee;
use App\Models\Tenant\TenantUser;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BusinessProfileController extends Controller
{
    public function getBusinessProfile(Request $request)
    {
        $tenantCompany = Company::first();

        $employee = Employee::first();

        $data = [
            "company" => new TenantCompanyResource($tenantCompany),
            "employee" => $employee ? new EmployeeResource($employee) : null
        ];

        return apiResponse(200, "Data retrived successfully", $data);
    }

    public function getCompanyLogo(Request $request)
    {
        $tenantCompany = Company::first();

        $data = [
            "logo" => $tenantCompany->logo
        ];

        return apiResponse(200, "Logo retrived successfully", $data);
    }

    public function updateBusinessProfile(BusinessProfileRequest $request)
    {
        $tenantCompany = Company::first();
        $employee = Employee::first();
        $masterCompany = MasterCompany::find($tenantCompany->company_id);

        if ($request->get("email")) {
            $masterUser = User::where("email", $masterCompany->email)->first();

            $masterUser->update([
                "email" => $request->email
            ]);
        }

        $masterCompany->update($request->getCompanyPayload());
        $masterCompany->businessRegions()->sync($request->business_regions);
        $employee->update($request->getEmployeePayload());
        $tenantCompany->update($request->getCompanyPayload());

        // 🔥 Handle pivot manually because of UUID
        // First, clear old regions
        \DB::connection('tenant')
            ->table('company_business_region')
            ->where('company_id', $tenantCompany->id)
            ->delete();

        // Then, insert the new ones
        foreach ($request->business_regions as $regionId) {
            \DB::connection('tenant')
                ->table('company_business_region')
                ->insert([
                    'company_id' => (string) $tenantCompany->id, // UUID stored as string
                    'business_region_id' => $regionId,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
        }

        $data = [
            "company" => new TenantCompanyResource($tenantCompany),
            "employee" => $employee ? new EmployeeResource($employee) : null
        ];

        return apiResponse(200, "Data retrived successfully", $data);
    }

    public function uploadBusinessLogo(BusinessLogoRequest $request)
    {
        $tenantCompany = Company::first();

        $masterCompany = MasterCompany::find($tenantCompany->company_id);

        $data = $request->validated();

        if ($request->remove_logo && $tenantCompany->logo) {
            Storage::disk('public')->delete($tenantCompany->logo);
            $data['logo'] = null;
        }

        // Handle Logo upload
        if ($request->logo && $request->logo instanceof UploadedFile) {
            // Optionally delete old one before replacing
            if ($tenantCompany->logo) {
                Storage::disk('public')->delete($tenantCompany->logo);
            }

            $data['logo'] = $request->logo->store('company_logos', 'public');
        }

        unset($data["remove_logo"]);

        $tenantCompany->update($data);

        $masterCompany->update([
            "logo" => $tenantCompany->logo
        ]);

        return apiResponse(200, "Logo updated successfully", new TenantCompanyResource($tenantCompany));
    }
}

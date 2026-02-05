<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BusinessLogoRequest;
use App\Http\Requests\BusinessProfileRequest;
use Illuminate\Http\UploadedFile;
use App\Http\Resources\EmployeeResource;
use Illuminate\Support\Facades\Storage;
use App\Http\Resources\TenantCompanyResource;
use App\Models\Company as MasterCompany;
use App\Models\Tenant\Company;
use App\Models\Tenant\Employee;
use App\Models\Tenant\TenantUser;
use Illuminate\Support\Facades\Log;
use App\Models\User;
use App\Services\MasterEmployeeSyncService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Helpers\DynamicTranslator;

class BusinessProfileController extends Controller
{
    protected MasterEmployeeSyncService $masterSyncService;

    public function __construct(
        MasterEmployeeSyncService $masterSyncService
    ) {
        $this->masterSyncService = $masterSyncService;
    }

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
 public function getBusinessProfileList(Request $request)
    {
        $tenantCompany = Company::first();
        $request->merge([               
                'view' => 'bussinessprofilelist'
            ]);

        $employee = Employee::first();

        $data = [
            "company" => new TenantCompanyResource($tenantCompany),
            "employee" => $employee ? new EmployeeResource($employee,'bussinessprofilelist') : null
        ];

        return apiResponse(200, "Data retrived successfully", $data);
    }

    public function getCompanyLogo(Request $request)
    {
        $tenantCompany = Company::first();

        $data = [
            "logo" => $tenantCompany->logo,
            "favicon" => $tenantCompany->favicon
        ];

        return apiResponse(200, "Logo retrived successfully", $data);
    }

    public function getCompanyName($lang)
    {
    
        $tenantCompany = Company::first();

        if (!$tenantCompany) {
             return apiResponse(200, "Company name retrieved successfully", ["name" => ""]);
        }

        $name = DynamicTranslator::auto_translate($tenantCompany->name, $lang);
        $data = [
            "name" => $name,
        ];

        return apiResponse(200, "Company name retrived successfully", $data);
    }

public function updateBusinessProfile(BusinessProfileRequest $request)
{
    $tenantCompany = Company::first();
    $employee = Employee::first();
    $masterCompany = MasterCompany::find($tenantCompany->company_id);
   
    if ($request->get("email")) {
        $masterUser = User::where("email", $masterCompany->email)->first();
        
        // FIX: Add null check before calling update()
        if ($masterUser) {
            $masterUser->update([
                "email" => $request->email
            ]);
        } else {
            // Log a warning but don't break the flow
            Log::warning("Master user not found for email: " . $masterCompany->email);
        }
    }

    $masterCompany->update($request->getCompanyPayload());
    $masterCompany->businessRegions()->sync($request->business_regions);
    $employee->update($request->getEmployeePayload());
    $tenantCompany->update($request->getCompanyPayload());

    // Sync to master database
    try {
        $this->masterSyncService->syncEmployeeToMaster($employee, 'update');
    } catch (\Exception $e) {
        Log::error('Failed to sync employee to master database on update', [
            'employee_id' => $employee->id,
            'error' => $e->getMessage()
        ]);
        // Don't fail the request, just log the error
    }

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
        $tenantIdentifier = getCurrentTenant();

        $tenantCompany = Company::first();

        $masterCompany = MasterCompany::find($tenantCompany->company_id);

        $data = $request->validated();

        if ($request->remove_logo && $tenantCompany->logo) {
            Storage::disk('public')->delete($tenantCompany->logo);
            $data['logo'] = null;
        }

        if ($request->remove_favicon && $tenantCompany->favicon) {
            Storage::disk('public')->delete($tenantCompany->favicon);
            $data['favicon'] = null;
        }

        // Handle Logo upload
        if ($request->logo && $request->logo instanceof UploadedFile) {
            // Optionally delete old one before replacing
            if ($tenantCompany->logo) {
                Storage::disk('public')->delete($tenantCompany->logo);
            }

            $data['logo'] = $request->logo->store("{$tenantIdentifier}/company_logos", 'public');
        }

        // Handle Favicon upload
        if ($request->favicon && $request->favicon instanceof UploadedFile) {
            // Optionally delete old one before replacing
            if ($tenantCompany->favicon) {
                Storage::disk('public')->delete($tenantCompany->favicon);
            }

          

            $data['favicon'] = $request->favicon->store("{$tenantIdentifier}/company_favicons", 'public');

          
        }

        unset($data["remove_logo"]);
        unset($data["remove_favicon"]);

        $tenantCompany->update($data);

        $masterCompany->update([
            "logo" => $tenantCompany->logo,
            "favicon" => $tenantCompany->favicon
        ]);

        return apiResponse(200, "Settings updated successfully", new TenantCompanyResource($tenantCompany));
    }

    public function favicon(Request $request)
    {
        $company = Company::first();

        if (!$company || !$company->logo) {
            return apiResponse(404, "favicon Not found");
        }

        $logo = $company->logo;

        if (filter_var($logo, FILTER_VALIDATE_URL)) {
            $parsed = parse_url($logo);
            $logo = ltrim($parsed['path'] ?? '', '/');
        }

        $logo = preg_replace('#^.*?storage/#', '', $logo);
        $logo = preg_replace('#^storage/#', '', $logo);
        $logo = preg_replace('#^public/#', '', $logo);

        if (!Storage::disk('public')->exists($logo)) {
            return apiResponse(404, "favicon Not found");
        }

        $logoPath = Storage::disk('public')->path($logo);

        $extension = strtolower(pathinfo($logoPath, PATHINFO_EXTENSION));

        if ($extension === 'png') {
            $source = imagecreatefrompng($logoPath);
        } elseif (in_array($extension, ['jpg', 'jpeg'])) {
            $source = imagecreatefromjpeg($logoPath);
        } else {
            abort(415, 'Unsupported logo format');
        }

        $favicon = imagecreatetruecolor(16, 16);
        imagealphablending($favicon, false);
        imagesavealpha($favicon, true);

        $width = imagesx($source);
        $height = imagesy($source);

        imagecopyresampled($favicon, $source, 0, 0, 0, 0, 16, 16, $width, $height);

        ob_start();
        imagepng($favicon);
        $imageData = ob_get_clean();

        imagedestroy($source);
        imagedestroy($favicon);

        return response($imageData)
            ->header('Content-Type', 'image/png')
            ->header('Cache-Control', 'public, max-age=86400');
    }
}

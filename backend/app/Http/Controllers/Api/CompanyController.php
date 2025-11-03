<?php

namespace App\Http\Controllers\Api;

use App\Models\Tenant\Company; // ✅ Master company model (not tenant)
use App\Models\Company as MasterCompany;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use App\Http\Requests\CompanyRegistrationRequest;
use App\Services\TenantService;
use App\Services\CompanyService;
use Exception;
use Illuminate\Http\JsonResponse;
use App\Models\Timezone;
use App\Jobs\SendCompanyRegistrationWelcomeJob;
class CompanyController extends Controller
{
    protected TenantService $tenantService;
    protected CompanyService $companyService;

    public function __construct(TenantService $tenantService, CompanyService $companyService)
    {
        $this->tenantService = $tenantService;
        $this->companyService = $companyService;
    }

    /**
     * ✅ List all companies from the master DB
     */
public function list(Request $request): JsonResponse
{
    try {
        // Query companies from master DB with employee count
        $companies = \DB::table('companies as c')
            ->leftJoin('employees as e', 'e.company_id', '=', 'c.id')
            ->select(
                'c.id',
                'c.name',
                'c.email',
                'c.contact_person',
                'c.phone',
                'c.reseller_id',
                'c.package',
                'c.status', // add status column
                \DB::raw('COUNT(e.id) as employee_count')
            )
            ->whereIn('c.status', ['active', 'suspended']) // only active or suspended
            ->when($request->get('search'), function ($q, $search) {
                $q->where('c.name', 'like', "%{$search}%")
                  ->orWhere('c.email', 'like', "%{$search}%")
                  ->orWhere('c.contact_person', 'like', "%{$search}%")
                  ->orWhere('c.reseller_id', 'like', "%{$search}%");
            })
            ->groupBy('c.id', 'c.name', 'c.email', 'c.contact_person', 'c.phone', 'c.reseller_id', 'c.package', 'c.status')
            ->orderBy('c.created_at', 'desc')
            ->paginate($request->get('per_page', 15));

        $data = $companies->getCollection()->map(function ($company) {
            return [
                'Company Id'   => $company->id,
                'Company Email'  => $company->email,
                'Contact Person' => $company->contact_person,
                'Mobile Number'  => $company->phone,
                'Reseller Name'  => $company->reseller_id,
                'Package'        => $company->package,
                'User Count'     => $company->employee_count,
                'Status'         => $company->status, // display status
            ];
        });

        return response()->json([
            'success' => true,
            'message' => 'Companies retrieved successfully',
            'data'    => $data,
            'meta'    => [
                'current_page' => $companies->currentPage(),
                'last_page'    => $companies->lastPage(),
                'per_page'     => $companies->perPage(),
                'total'        => $companies->total(),
            ],
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch companies',
            'error'   => $e->getMessage(),
        ], 500);
    }
}


public function delete($id): JsonResponse
{
    try {
        $company = MasterCompany::with('database')->find($id);

        if (!$company) {
            return response()->json([
                'success' => false,
                'message' => 'Company not found',
            ], 404);
        }

        // Soft delete the company
        $company->delete();



        return response()->json([
            'success' => true,
            'message' => 'Company deleted successfully (soft deleted)',
        ]);

    } catch (Exception $e) {
        \Log::error('Company delete failed', ['error' => $e->getMessage()]);

        return response()->json([
            'success' => false,
            'message' => 'Failed to delete company',
            'error'   => $e->getMessage(),
        ], 500);
    }
}





    public function register(CompanyRegistrationRequest $request): JsonResponse
    {
        try {


            // $identifier = explode('.', $request->getHost())[0];

            // if ($identifier !== 'crm' && $identifier !== 'localhost') {
            //     return response()->json(['message' => 'You can not register company'], 400);
            // }

            $companyData = $request->only(['name', 'email', 'phone', 'address','identifier', 'country_code', 'crm_type']);
            $ip = $request->ip();

            // Handle localhost or LAN IPs
            if (in_array($ip, ['::1', '127.0.0.1']) || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.') ) {
                // Get your public IP for accurate location
              $ipResponse = \Illuminate\Support\Facades\Http::withoutVerifying()->timeout(5)->get('https://api.ipify.org?format=json');                if ($ipResponse->ok()) {
                    $ip = $ipResponse->json()['ip'] ?? $ip;
                } else {
                    // fallback to machine’s LAN IP
                    $ip = getHostByName(getHostName());
                }
            }

            $locationDetails = getLocationDetailsBasesOnIP($ip);

            $userData = $request->only(['name', 'email', 'password']);
            $employeeData = [
                "password" => Hash::make($request->password),
                "work_email" => $request->email,
                "username" => $request->identifier,
                "first_name" => ucfirst(strtolower($request->name)),
                "mobile_no" => $request->phone,
                "job_title" => "CEO"
            ];
            if ($locationDetails) {
                $timezone = Timezone::where('name', $locationDetails['timezone'])->first();
                $companyData['timezone_id'] = $timezone->id  ?? NULL;
                $employeeData['timezone_id'] = $timezone->id  ?? NULL;
            }

            $result = $this->tenantService->createCompanyWithTenant($companyData, $userData, $employeeData);

            //Send welcome email
            SendCompanyRegistrationWelcomeJob::dispatch($result['company'], $result['user'], $result['employee']);



            return response()->json([
                'success' => true,
                'message' => 'Company registered successfully',
                'data' => [
                    'company' => [
                        'id' => $result['company']->id,
                        'name' => $result['company']->name,
                        'identifier' => $result['company']->identifier,
                        'company_url' => $result['company']->identifier_url,
                        "crm_type" => $result["company"]->crm_type
                    ],
                    'user' => [
                        'id' => $result['user']->id,
                        'name' => $result['user']->name,
                        'email' => $result['user']->email,
                        'role' => $result['user']->role
                    ],
                    "employee" => $result["employee"]
                ]
            ], 201);

        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Company registration failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function checkIdentifier(string $identifier): JsonResponse
    {
        $exists = \App\Models\Company::where('identifier', $identifier)->exists();

        return response()->json([
            'available' => !$exists,
            'identifier' => $identifier
        ]);
    }


  public function updateStatus($id, $status)
{
    try {
        $company = MasterCompany::find($id);
        if (!$company) {
        
            return apiResponse(404, "Company not found");
        }

        // Map 'block' to 'suspended' for backward compatibility
        $status = ($status === 'block') ? 'suspended' : $status;

        $allowed = ['active', 'inactive', 'suspended'];
        if (!in_array($status, $allowed)) {
            return apiResponse(400, "Invalid status. Allowed: active, inactive, suspended");
        }

        $company->status = $status;
        $company->save();

        return apiResponse(200, "Company status updated successfully", new CompanyRegistrationResource($company));
    } catch (\Exception $e) {
        return apiResponse(500, "Failed to update company status: " . $e->getMessage());
    }
}

}

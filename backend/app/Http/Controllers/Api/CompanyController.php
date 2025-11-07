<?php
 
namespace App\Http\Controllers\Api;
 
use App\Models\Tenant\Company; // ✅ Master company model (not tenant)
use App\Models\Company as MasterCompany;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use App\Http\Requests\CompanyRegistrationRequest;
use App\Services\TenantService;
use Illuminate\Support\Facades\Validator;
use App\Services\CompanyService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use App\Models\Timezone;
use App\Jobs\SendCompanyRegistrationWelcomeJob;
use App\Jobs\SendCompanyCreationWelcomeJob;

use Illuminate\Support\Facades\Log;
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
        // Query companies from master DB with employee count and reseller name
        $companies = \DB::table('companies as c')
            ->leftJoin('employees as e', 'e.company_id', '=', 'c.id')
            ->leftJoin('resellers as r', 'r.id', '=', 'c.reseller_id')
            ->select(
                'c.id',
                'c.name',
                'c.email',
                'c.contact_person',
                'c.phone',
                'c.reseller_id',
                'c.package',
                'c.status',
                'c.logo',
                'r.name as reseller_name',
                \DB::raw('COUNT(e.id) as employee_count')
            )
            ->whereIn('c.status', ['active', 'suspended'])
            ->when($request->get('search'), function ($q, $search) {
                $q->where('c.name', 'like', "%{$search}%")
                  ->orWhere('c.email', 'like', "%{$search}%")
                  ->orWhere('c.contact_person', 'like', "%{$search}%")
                  ->orWhere('c.reseller_id', 'like', "%{$search}%")
                  ->orWhere('r.name', 'like', "%{$search}%");
            })
            ->when($request->filled('reseller_id'), function ($q) use ($request) {
                $q->where('c.reseller_id', $request->reseller_id)
                ->where('c.is_reseller', '!=', 1);
            })
            ->groupBy(
                'c.id',
                'c.name',
                'c.email',
                'c.contact_person',
                'c.phone',
                'c.reseller_id',
                'c.package',
                'c.status',
                'c.logo',
                'r.name'
            )
            ->orderBy('c.created_at', 'desc')
            ->paginate($request->get('per_page', 10));
 
        $data = $companies->getCollection()->map(function ($company) {
            // If logo is stored as path, convert to full URL
            $logoUrl = $company->logo;
           // More specific check - only convert if it's clearly a file path
            if (!empty($logoUrl) && !preg_match('/^https?:\/\//', $logoUrl)) {
                $logoUrl = asset('storage/' . $logoUrl);
            }
                        return [
                'company_id'     => $company->id,
                'company_name'   => $company->name,
                'company_email'  => $company->email,
                'contact_person' => $company->contact_person,
                'mobile_number'  => $company->phone,
                'reseller_id'    => $company->reseller_id,
                'reseller_name'  => $company->reseller_name,
                'package'        => $company->package,
                'user_count'     => $company->employee_count,
                'status'         => $company->status,
                'logo'           => $logoUrl, // Full URL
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
 
 
 
 
 
 
 
    public function register(CompanyRegistrationRequest $request): JsonResponse
    {
        try {
       
            // $identifier = explode('.', $request->getHost())[0];
 
            // if ($identifier !== 'crm' && $identifier !== 'localhost') {
            //     return response()->json(['message' => 'You can not register company'], 400);
            // }
 
            $companyData = $request->only(['name', 'email', 'phone', 'address','identifier', 'country_code', 'crm_type']);
            $ip = $request->ip();
          //  \Log::error('Company creation failed: ' . $companyData);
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
/**
 * ✅ Create company record only (without tenant setup)
 */
 
public function createCompany(Request $request): JsonResponse
{

    if ($request->reseller_id == "0" || $request->reseller_id === "" || $request->reseller_id === "0") {
        $request->merge(['reseller_id' => null]);
    }
    try {
       
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|unique:companies,name|max:255',
            'email' => 'required|email|unique:companies,email',
            'phone' => 'required|string|max:20',
            'address' => 'nullable|string',
            'identifier' => 'nullable|string|unique:companies,identifier|alpha_dash|max:50',
            'country_code' => 'nullable|string|max:5',
            'crm_type' => 'nullable|string|in:default,premium,enterprise',
            'contact_person' => 'nullable|string|max:255',
            'status' => 'nullable|string|in:active,inactive,suspended',
            'timezone_id' => 'nullable|integer',
            'reseller_id' => 'nullable|integer|exists:resellers,id',
            'is_reseller' => 'nullable|boolean',
            'password' => 'required|string',
            'logo' => 'nullable|image'
        ]);
 
        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()->toArray()
            ], 422);
        }
 
        $validated = $validator->validated();
 
        // Handle logo upload - store only the path, NOT the full URL
        $logoPath = null;
        if ($request->hasFile('logo') && $request->file('logo')->isValid()) {
            $logoFile = $request->file('logo');
            $logoPath = $logoFile->store('company-logos', 'public');
            // Store only the path like: 'company-logos/filename.png'
            // Don't generate full URL here
        }
 
        // Add logo PATH (not URL) to validated data
        $validated['logo'] = $logoPath;
 
        // 🌍 Get location details from IP (optional)
        $ip = $request->ip();
        $locationDetails = function_exists('getLocationDetailsBasesOnIP')
            ? getLocationDetailsBasesOnIP($ip)
            : null;
 
        // ✅ Try setting timezone from IP if not provided
        if (
            (!isset($validated['timezone_id']) || empty($validated['timezone_id'])) &&
            $locationDetails &&
            isset($locationDetails['timezone'])
        ) {
            $timezone = Timezone::where('name', $locationDetails['timezone'])->first();
            if ($timezone && isset($timezone->id)) {
                $validated['timezone_id'] = $timezone->id;
            }
        }
 
        // ✅ Fallback if still missing or invalid
        if (
            empty($validated['timezone_id']) ||
            !Timezone::where('id', $validated['timezone_id'])->exists()
        ) {
            $fallbackTimezone = Timezone::where('name', 'UTC')->first() ?? Timezone::first();
            if (!$fallbackTimezone) {
                throw new \Exception("No valid timezone found in database.");
            }
            $validated['timezone_id'] = $fallbackTimezone->id;
        }
 
        // ✅ Set default is_reseller value if not provided
        if (!isset($validated['is_reseller'])) {
            $validated['is_reseller'] = 0; // Default to 0 for regular companies
        }
            $result = $this->tenantService->createCompanyOnly($validated);



            // ✅ Send welcome message with ONLY 2 parameters
            SendCompanyCreationWelcomeJob::dispatch($result['company'], $result['employee']);


        // Generate full URL for response only (not for storage)
        $companyLogo = $result['company']->logo;
        if (!empty($companyLogo) && !str_contains($companyLogo, 'http')) {
            // If it's a path, convert to full URL
            $companyLogo = asset('storage/' . $companyLogo);
        }
 
        return response()->json([
            'success' => true,
            'message' => 'Company and employee created successfully',
            'data' => [
                'company' => [
                    'id' => $result['company']->id,
                    'name' => $result['company']->name,
                    'email' => $result['company']->email,
                    'phone' => $result['company']->phone,
                    'identifier' => $result['company']->identifier,
                    'company_url' => $result['company_url'],
                    'crm_type' => $result['company']->crm_type,
                    'status' => $result['company']->status,
                    'contact_person' => $result['company']->contact_person,
                    'reseller_id' => $result['company']->reseller_id,
                    'is_reseller' => $result['company']->is_reseller,
                    'logo' => $companyLogo, // Full URL for response
                    'external_services' => $result['external_services'],
                    'created_at' => $result['company']->created_at,
                ],
                'employee' => [
                    'id' => $result['employee']->id,
                    'employee_id' => $result['employee']->employee_id,
                    'first_name' => $result['employee']->first_name,
                    'work_email' => $result['employee']->work_email,
                    'mobile_no' => $result['employee']->mobile_no,
                    'company_id' => $result['employee']->company_id,
                    'role_id' => $result['employee']->role_id,
                    'is_active' => $result['employee']->is_active,
                ]
            ]
        ], 201);
    } catch (Exception $e) {
        \Log::error('Company creation failed: ' . $e->getMessage(), [
            'request_data' => $request->all()
        ]);
 
        return response()->json([
            'success' => false,
            'message' => 'Company creation failed',
            'error' => $e->getMessage()
        ], 500);
    }
}
public function blockCompany($id): JsonResponse
{
    try {
        $company = MasterCompany::find($id);
       
        if (!$company) {
            return response()->json([
                'success' => false,
                'message' => 'Company not found'
            ], 404);
        }
 
        // Toggle block status
        $newStatus = $company->status === 'suspended' ? 'active' : 'suspended';
        $company->status = $newStatus;
        $company->save();
 
        $action = $newStatus === 'suspended' ? 'blocked' : 'unblocked';
 
        return response()->json([
            'success' => true,
            'message' => "Company {$action} successfully",
            'data' => [
                'company' => [
                    'id' => $company->id,
                    'name' => $company->name,
                    'email' => $company->email,
                    'status' => $company->status,
                    'action' => $action
                ]
            ]
        ]);
 
    } catch (Exception $e) {
        \Log::error('Company block operation failed: ' . $e->getMessage(), [
            'company_id' => $id
        ]);
 
        return response()->json([
            'success' => false,
            'message' => 'Company block operation failed',
            'error' => $e->getMessage()
        ], 500);
    }
}

public function updateCompany(Request $request, $id): JsonResponse
{
    try {
        $company = MasterCompany::find($id);

        if (!$company) {
            return response()->json([
                'success' => false,
                'message' => 'Company not found'
            ], 404);
        }

        \Log::debug('Starting company update', ['company_id' => $id, 'current_logo' => $company->getRawOriginal('logo')]);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|email|unique:companies,email,' . $id,
            'phone' => 'sometimes|string|max:20',
            'address' => 'nullable|string',
            'identifier' => 'sometimes|string|unique:companies,identifier,' . $id . '|alpha_dash|max:50',
            'country_code' => 'nullable|string|max:5',
            'crm_type' => 'nullable|string|in:default,premium,enterprise',
            'contact_person' => 'nullable|string|max:255',
            'status' => 'nullable|string|in:active,inactive,suspended',
            'timezone_id' => 'nullable|integer',
            'logo' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg,webp|max:2048',
            'remove_logo' => 'nullable|boolean'
        ]);
          if (
            empty($validated['timezone_id']) ||
            !Timezone::where('id', $validated['timezone_id'])->exists()
        ) {
            $fallbackTimezone = Timezone::where('name', 'UTC')->first() ?? Timezone::first();
            if (!$fallbackTimezone) {
                $fallbackTimezone = Timezone::create(['name' => 'UTC']);
            }
            $validated['timezone_id'] = $fallbackTimezone->id;
        }

        \Log::debug('Validated data', ['validated' => $validated]);

        // Handle logo upload/removal
        if ($request->has('remove_logo') && $request->boolean('remove_logo')) {
            \Log::debug('Removing logo');
            
            // Remove existing logo file using RAW database value
            $currentLogo = $company->getRawOriginal('logo');
            if (!empty($currentLogo)) {
                $logoPath = $this->extractLogoPath($currentLogo);
                \Log::debug('Deleting logo file', ['path' => $logoPath]);
                if (Storage::disk('public')->exists($logoPath)) {
                    Storage::disk('public')->delete($logoPath);
                }
            }
            $validated['logo'] = null;
            
        } elseif ($request->hasFile('logo') && $request->file('logo')->isValid()) {
            \Log::debug('Uploading new logo');
            
            $logoFile = $request->file('logo');
            
            // Delete old logo if exists using RAW database value
            $currentLogo = $company->getRawOriginal('logo');
            if (!empty($currentLogo)) {
                $oldLogoPath = $this->extractLogoPath($currentLogo);
                \Log::debug('Deleting old logo file', ['path' => $oldLogoPath]);
                if (Storage::disk('public')->exists($oldLogoPath)) {
                    Storage::disk('public')->delete($oldLogoPath);
                }
            }
            
            // Store ONLY the path
            $logoPath = $logoFile->store('company-logos', 'public');
            $validated['logo'] = $logoPath; // Store: 'company-logos/filename.png'
            \Log::debug('New logo stored', ['path' => $logoPath]);
        }

        \Log::debug('Data being sent to TenantService', ['logo_value' => $validated['logo'] ?? 'not set']);

        

        // ✅ Update company using TenantService
        $result = $this->tenantService->updateCompany($company, $validated);

        // ✅ Get fresh instance and RAW logo value
        $updatedCompany = MasterCompany::find($id);
        $rawLogo = $updatedCompany->getRawOriginal('logo');
        
        \Log::debug('After update - raw logo from DB', ['raw_logo' => $rawLogo]);

        // Convert path to URL for response ONLY
        $companyLogo = null;
        if (!empty($rawLogo)) {
            $companyLogo = asset('storage/' . $rawLogo);
            \Log::debug('Converted logo URL', ['url' => $companyLogo]);
        }

        return response()->json([
            'success' => true,
            'message' => $result['message'],
            'data' => [
                'company' => [
                    'id' => $updatedCompany->id,
                    'name' => $updatedCompany->name,
                    'email' => $updatedCompany->email,
                    'phone' => $updatedCompany->phone,
                    'identifier' => $updatedCompany->identifier,
                    'company_url' => $this->tenantService->generateCompanyUrl($updatedCompany->identifier),
                    'crm_type' => $updatedCompany->crm_type,
                    'status' => $updatedCompany->status,
                    'contact_person' => $updatedCompany->contact_person,
                    'logo' => $companyLogo, // Properly formatted URL
                    'updated_at' => $updatedCompany->updated_at
                ]
            ]
        ]);

    } catch (Exception $e) {
        \Log::error('Company update failed: ' . $e->getMessage(), [
            'company_id' => $id,
            'request_data' => $request->all(),
            'trace' => $e->getTraceAsString()
        ]);

        return response()->json([
            'success' => false,
            'message' => 'Company update failed',
            'error' => $e->getMessage()
        ], 500);
    }
}



/**
 * Extract logo path from URL (if stored as URL) or return as-is
 */
private function extractLogoPath($logoValue): string
{
    if (empty($logoValue)) {
        return '';
    }
    
    // If it's already a path, return as-is
    if (!str_contains($logoValue, 'http')) {
        return $logoValue;
    }
    
    // Extract path from URL
    $path = str_replace(asset('storage/'), '', $logoValue);
    $path = str_replace('http://localhost/crm/backend/public/storage/', '', $path);
    $path = str_replace('storage/', '', $path);
    
    return $path;
}


 
/**
 * ✅ Get company details by ID
 */
public function show($id): JsonResponse
{
    try {
        $company = MasterCompany::with('database')->find($id);
       
        if (!$company) {
            return response()->json([
                'success' => false,
                'message' => 'Company not found'
            ], 404);
        }

        // Handle logo URL conversion
        $logoUrl = $company->logo;
        // More specific check - only convert if it's clearly a file path
        if (!empty($logoUrl) && !preg_match('/^https?:\/\//', $logoUrl)) {
            $logoUrl = asset('storage/' . $logoUrl);
        }
 
        return response()->json([
            'success' => true,
            'message' => 'Company retrieved successfully',
            'data' => [
                'company' => [
                    'id' => $company->id,
                    'name' => $company->name,
                    'email' => $company->email,
                    'phone' => $company->phone,
                    'address' => $company->address,
                    'identifier' => $company->identifier,
                    'company_url' => $this->tenantService->generateCompanyUrl($company->identifier),
                    'crm_type' => $company->crm_type,
                    'country_code' => $company->country_code,
                    'status' => $company->status,
                    'contact_person' => $company->contact_person,
                    'timezone_id' => $company->timezone_id,
                    'database_name' => $company->database_name,
                    'gotincite_company_id' => $company->gotincite_company_id,
                    'ninja_support_company_id' => $company->ninja_support_company_id,
                    'logo' => $logoUrl, // Add logo URL here
                    'created_at' => $company->created_at,
                    'updated_at' => $company->updated_at
                ]
            ]
        ]);
 
    } catch (Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch company',
            'error' => $e->getMessage()
        ], 500);
    }
}
/**
 * ✅ Delete company
 */
public function destroy($id): JsonResponse
{
    try {
        $company = MasterCompany::find($id);
       
        if (!$company) {
            return response()->json([
                'success' => false,
                'message' => 'Company not found'
            ], 404);
        }
 
        $result = $this->tenantService->deleteTenant($company);
 
        if ($result) {
            return response()->json([
                'success' => true,
                'message' => 'Company deleted successfully'
            ]);
        } else {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete company'
            ], 500);
        }
 
    } catch (Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Company deletion failed',
            'error' => $e->getMessage()
        ], 500);
    }
}
 
}
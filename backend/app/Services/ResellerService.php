<?php

namespace App\Services;

use App\Models\Reseller;
use App\Models\User;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use App\Models\Country;
use App\Models\State;
use App\Models\City;


use Exception;

class ResellerService
{
    protected bool $isProduction;
    protected TenantService $tenantService;

    public function __construct(TenantService $tenantService)
    {
        $this->tenantService = $tenantService;
        $this->isProduction = $this->isProductionEnvironment();
    }

    /**
     * Determine if we're in production environment
     */
    protected function isProductionEnvironment(): bool
    {
        return config('app.env') === 'production';
    }

    /** ✅ Register reseller with complete setup - WITH ACTUAL DATABASE CREATION */
public function registerReseller(Request $request): array
{
    try {
        // Validate IDs exist
        Country::findOrFail($request->country_id);
        State::findOrFail($request->state_id);
        City::findOrFail($request->city_id);

        // Prepare reseller data
        $data = [
            'name' => $request->name,
            'contact_person' => $request->contact_person ?? $request->name,
            'phone_number' => $request->phone_number ?? $request->phone,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'business_name' => $request->business_name,
            'business_phone' => $request->business_phone,
            'address' => $request->address,
            'zip' => $request->zip,
            'business_niche' => $request->business_niche,
            // Store only IDs
            'country_id' => $request->country_id,   // ✅ must be present
    'state_id' => $request->state_id,       // ✅ must be present
    'city_id' => $request->city_id, 
        ];

        // Handle logo upload
        if ($request->hasFile('reseller_logo')) {
            $data['reseller_logo'] = $request->file('reseller_logo')->store('resellers/logos', 'public');
        }

       if ($request->hasFile('favicon')) {
           $data['favicon'] = $request->file('favicon')->store('company-favicons', 'public');
        } 

     
        // Generate sequential employee_id
        $lastReseller = Reseller::orderByDesc('id')->first();
        $nextNumber = $lastReseller ? ((int) substr($lastReseller->employee_id, 2) + 1) : 1;
        $data['employee_id'] = 'RE' . str_pad($nextNumber, 3, '0', STR_PAD_LEFT);

        // Create reseller
        $reseller = Reseller::create($data);

        // Create tenant
        $tenantResult = $this->createTenantForReseller($request, $reseller);

        return [
            'reseller' => $reseller,
            'company' => $tenantResult['company'],
            'employee' => $tenantResult['employee'],
            'message' => 'Reseller registered successfully with company and tenant database'
        ];

    } catch (Exception $e) {
        if (isset($reseller)) {
            try {
                $reseller->delete();
            } catch (Exception $deleteError) {
                \Log::error('Failed to cleanup reseller after tenant creation failure: ' . $deleteError->getMessage());
            }
        }
        throw new Exception('Reseller registration failed: ' . $e->getMessage());
    }
}

private function createTenantForReseller(Request $request, Reseller $reseller): array
{
    // Prepare company data for tenant creation
    $companyName = $request->name;
    $identifier = $this->generateCompanyIdentifier($request->name);


 
    
    $companyData = [
        'name' => $companyName,
        'email' => $request->email,
        'phone' => $request->phone_number ?? $request->phone,
        'identifier' => $identifier,
        'address' => $request->address ?? null,
        'country_code' => $request->country_code ?? null,
        'crm_type' => $request->crm_type ?? null,
        'timezone_id' => $request->timezone_id ?? null,
        'contact_person' => $request->contact_person ?? $request->name,
        'reseller_id' => $reseller->id,
        'is_reseller' => 1,
        'password' => $request->password,
        'logo' => $reseller->reseller_logo,
        'favicon' =>  $reseller->favicon,


    ];

    $employeeData = [
        'company_id' => 0, // Will be set by tenant service
        'tenant_employee_id' => 0,
        'username' => $reseller->employee_id,
        'first_name' => $reseller->contact_person,
        'work_email' => $reseller->email,
        'mobile_no' => $reseller->phone_number,
        'password' => Hash::make($request->password),
        'is_active' => 1,
        'created_at' => now(),
        'updated_at' => now(),
        'employee_id' => $reseller->employee_id,
        'reseller_id' => $reseller->id,
    ];

    \Log::debug('=== DEBUG: Before createCompanyOnly ===', [
        'reseller_id' => $reseller->id,
        'company_data_reseller_id' => $companyData['reseller_id'],
        'company_data_is_reseller' => $companyData['is_reseller'],
    ]);

    // Call createCompanyOnly
    $tenantResult = $this->tenantService->createCompanyOnly($companyData);
    
    $updateData = [
        'reseller_id' => $reseller->id,
        'is_reseller' => 1
    ];
    
    // Also update logo if it exists
    if ($reseller->reseller_logo) {
        $updateData['logo'] = $reseller->reseller_logo;
    }
     if ($reseller->favicon) {
        $updateData['favicon'] = $reseller->favicon;
    }
    
    $tenantResult['company']->update($updateData);
    // Refresh the company instance
    $tenantResult['company'] = $tenantResult['company']->fresh();

    \Log::debug('=== DEBUG: After force update ===', [
        'company_id' => $tenantResult['company']->id,
        'company_reseller_id' => $tenantResult['company']->reseller_id,
        'company_is_reseller' => $tenantResult['company']->is_reseller,
    ]);

    return $tenantResult; // Just return the tenant result as-is
}

    /** ✅ Generate unique company identifier */
    private function generateCompanyIdentifier(string $companyName): string
    {
        $identifier = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $companyName));
        
        $baseIdentifier = $identifier;
        $counter = 1;
        
        while (Company::where('identifier', $identifier)->exists()) {
            $identifier = $baseIdentifier . $counter;
            $counter++;
        }
        
        return $identifier;
    }

    /** ✅ Generate unique company slug */
    private function generateCompanySlug(string $companyName): string
    {
        $slug = Str::slug($companyName);
        
        $baseSlug = $slug;
        $counter = 1;
        
        while (Company::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . $counter;
            $counter++;
        }
        
        return $slug;
    }

    /** ✅ Generate database name */
    private function generateDatabaseName(string $identifier): string
    {
        $prefix = $this->isProduction ? 'tenant_' : 'archescrm_tenent_';
        
        $cleanIdentifier = strtolower(preg_replace('/[^a-zA-Z0-9]/', '_', $identifier));
        
        $dbName = $prefix . $cleanIdentifier;
        
        $baseDbName = $dbName;
        $counter = 1;
        
        while (Company::where('database_name', $dbName)->exists()) {
            $dbName = $baseDbName . '_' . $counter;
            $counter++;
            
            if ($counter > 100) {
                break;
            }
        }
        
        return $dbName;
    }

    /** ✅ Create reseller (admin method) with company - WITH ACTUAL DATABASE */
public function createReseller(Request $request): array
{
    try {
        // Prepare reseller data
        $data = [
            'name' => $request->name,
            'contact_person' => $request->contact_person ?? $request->name,
            'phone_number' => $request->phone_number ?? $request->phone,
            'email' => $request->email,
            'password' => Hash::make($request->password),
        ];

        // Handle logo upload
        if ($request->hasFile('reseller_logo')) {
            $data['reseller_logo'] = $request->file('reseller_logo')->store('resellers/logos', 'public');
        }

        // Generate sequential employee_id
        $lastReseller = Reseller::orderByDesc('id')->first();
        if ($lastReseller && $lastReseller->employee_id) {
            $number = (int) substr($lastReseller->employee_id, 2);
            $nextNumber = $number + 1;
        } else {
            $nextNumber = 1;
        }
        $data['employee_id'] = 'RE' . str_pad($nextNumber, 3, '0', STR_PAD_LEFT);

        // Create reseller
        $reseller = Reseller::create($data);

        // ✅ USE TENANT SERVICE TO CREATE ACTUAL DATABASE
        $tenantResult = $this->createTenantForReseller($request, $reseller);

        return [
            'reseller' => $reseller,
            'company' => $tenantResult['company'],
            'employee' => $tenantResult['employee'], // Use employee instead of user
            'message' => 'Reseller created successfully with company and tenant database'
        ];

    } catch (Exception $e) {
        // Cleanup reseller if tenant creation fails
        if (isset($reseller)) {
            try {
                $reseller->delete();
            } catch (Exception $deleteError) {
                \Log::error('Failed to cleanup reseller after tenant creation failure: ' . $deleteError->getMessage());
            }
        }
        throw new Exception('Reseller creation failed: ' . $e->getMessage());
    }
}



    /** ✅ List all resellers with company count */
    public function listResellers(Request $request)
    {
        $query = Reseller::withCount('companies');

        // 🔍 Search filter
        if ($search = $request->get('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%$search%")
                  ->orWhere('contact_person', 'like', "%$search%")
                  ->orWhere('phone_number', 'like', "%$search%")
                  ->orWhere('email', 'like', "%$search%");
            });
        }

        $resellers = $query->orderByDesc('created_at')->get();

        return $resellers->map(function ($reseller) {
            return [
                'id' => $reseller->id,
                'name' => $reseller->name,
                'no_of_companies' => $reseller->companies_count ?? 0,
                'email' => $reseller->email,
                'phone_number' => $reseller->phone_number ? '+' . $reseller->phone_number : null,
                'contact_person' => $reseller->contact_person,
                'reseller_logo' => $reseller->reseller_logo_url,
                'employee_id' => $reseller->employee_id,
                'created_at' => optional($reseller->created_at)->format('Y-m-d'),
            ];
        });
    }

    /** ✅ Show single reseller with companies count */
public function showReseller($id)
{
    $reseller = Reseller::with(['countryData', 'stateData', 'cityData'])
        ->withCount('companies')
        ->findOrFail($id);

    return [
        'id' => $reseller->id,
        'name' => $reseller->name,
        'contact_person' => $reseller->contact_person,
        'email' => $reseller->email,
        'phone_number' => $reseller->phone_number,
        'company_count' => $reseller->companies_count ?? 0,
        'reseller_logo' => $reseller->reseller_logo_url,
         'favicon' => $this->formatFaviconUrl($reseller->favicon),
        'employee_id' => $reseller->employee_id,
        'business_name' => $reseller->business_name,
        'business_phone' => $reseller->business_phone,
        'address' => $reseller->address,
        'zip' => $reseller->zip,
        'business_niche' => $reseller->business_niche,
         'country_id' => $reseller->country_id,   // ✅ must be present
        'state_id' => $reseller->state_id,       // ✅ must be present
        'city_id' => $reseller->city_id, 
       
    ];
}


private function formatFaviconUrl($logoValue): ?string
{
    if (empty($logoValue)) {
        \Log::debug('formatLogoUrl: Empty logo value, returning null');
        return null;
    }
    
    \Log::debug('formatLogoUrl: Processing', ['input' => $logoValue]);
    
    // If it's already a full URL, return as-is (this might happen with old data)
    if (filter_var($logoValue, FILTER_VALIDATE_URL)) {
        \Log::debug('formatLogoUrl: Already URL, returning as-is');
        return $logoValue;
    }
    
    // If it contains 'company-logos/', it's a storage path that needs conversion
    if (strpos($logoValue, 'company-favicons/') !== false) {
        $logoUrl = asset('storage/' . $logoValue);
        \Log::debug('formatLogoUrl: Converted storage path to URL', ['path' => $logoValue, 'url' => $logoUrl]);
        return $logoUrl;
    }
    
    // For any other string, assume it's a storage path
    $logoUrl = asset('storage/' . $logoValue);
    \Log::debug('formatLogoUrl: Default conversion', ['path' => $logoValue, 'url' => $logoUrl]);
    return $logoUrl;
}
    /** ✅ Update reseller */
 public function updateReseller(Request $request, $id): array
{
    $reseller = Reseller::findOrFail($id);
 
    // Load related location models
    $country = $request->country_id ? Country::find($request->country_id) : null;
    $state = $request->state_id ? State::find($request->state_id) : null;
    $city = $request->city_id ? City::find($request->city_id) : null;
 
    $data = [
        'name' => $request->name,
        'contact_person' => $request->contact_person ?? $request->name,
        'phone_number' => $request->phone_number ?? $request->phone,
        'email' => $request->email,
        'business_name' => $request->business_name,
        'business_phone' => $request->business_phone,
        'address' => $request->address,
        'zip' => $request->zip,
        'business_niche' => $request->business_niche,
    ];
 
    // Handle location details if provided
    if ($country) {
        $data['country_id'] = $country->id;
        $data['country'] = $country->name;
    }
 
    if ($state) {
        $data['state_id'] = $state->id;
        $data['state'] = $state->name;
    }
 
    if ($city) {
        $data['city_id'] = $city->id;
        $data['city'] = $city->name;
    }
 
    // Update password if provided
    if ($request->filled('password')) {
        $data['password'] = Hash::make($request->password);
    }
 
    // Handle logo upload
    if ($request->hasFile('reseller_logo')) {
        if ($reseller->reseller_logo) {
            Storage::disk('public')->delete($reseller->reseller_logo);
        }
 
        $data['reseller_logo'] = $request->file('reseller_logo')->store('resellers/logos', 'public');
 
        // Sync updated logo with linked company
        $this->syncResellerLogoWithCompany($reseller, $data['reseller_logo']);
    }
 
    if ($request->hasFile('favicon')) {
        if ($reseller->favicon) {
            Storage::disk('public')->delete($reseller->favicon);
        }
 
        $data['favicon'] = $request->file('favicon')->store('company-favicons', 'public');
 
        // Sync updated logo with linked company
        $this->syncResellerFaviconWithCompany($reseller, $data['favicon']);
    }
 
    // Save updates
    $reseller->update($data);
 
    // Update linked company and sync to tenant database
    if ($reseller->companies()->exists()) {
        $company = $reseller->companies()->first();
       
        $companyData = [
            'name' => $reseller->business_name ?? $reseller->name,
            'address' => $reseller->address,
            'country_code' => $country?->code,
            'contact_person' => $reseller->contact_person,
            'logo' => $reseller->reseller_logo,
        ];
 
        // Update the company
        $company->update($companyData);
 
        // Sync updates to tenant database
               $this->tenantService->setupTenantDatabaseForCompanyUpdate($company);
    }
 
    return [
        'reseller' => $reseller->fresh(),
        'message' => 'Reseller updated successfully'
    ];
}

    private function syncResellerLogoWithCompany(Reseller $reseller, string $logoPath): void
{
    if ($reseller->companies()->exists()) {
        $company = $reseller->companies()->first();
        
        // Delete old company logo if exists
        if ($company->logo) {
            Storage::disk('public')->delete($company->logo);
        }
        
        // Update company with same logo
        $company->update(['logo' => $logoPath]);
    }
}

    private function syncResellerFaviconWithCompany(Reseller $reseller, string $logoPath): void
{
    if ($reseller->companies()->exists()) {
        $company = $reseller->companies()->first();
        
        // Delete old company logo if exists
        if ($company->logo) {
            Storage::disk('public')->delete($company->favicon);
        }
        
        // Update company with same logo
        $company->update(['favicon' => $logoPath]);
    }
}



    /** ✅ Delete reseller */
    public function deleteReseller($id)
    {
        $reseller = Reseller::findOrFail($id);

        // 🗑️ Delete logo if exists
        if ($reseller->reseller_logo && Storage::disk('public')->exists($reseller->reseller_logo)) {
            Storage::disk('public')->delete($reseller->reseller_logo);
        }

        $reseller->delete();
    }

    /** ✅ Dropdown/form data */
    public function getFormData()
    {
        $resellers = Reseller::withCount('companies')
            ->orderBy('name', 'asc')
            ->get(['id', 'name', 'email', 'employee_id']);

        $resellerCounts = $resellers->mapWithKeys(function ($reseller) {
            return [$reseller->id => $reseller->companies_count ?? 0];
        });

        return [
            'resellers' => $resellers,
            'reseller_counts' => $resellerCounts,
            'status_options' => ['active', 'inactive'],
        ];
    }
}
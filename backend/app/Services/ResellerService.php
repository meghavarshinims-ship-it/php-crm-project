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
        // Prepare reseller data
        $data = [
            'name' => $request->name,
            'contact_person' => $request->contact_person ?? $request->name,
            'phone_number' => $request->phone_number ?? $request->phone,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            // New required fields
            'business_name' => $request->business_name,
            'business_phone' => $request->business_phone,
            'address' => $request->address,
            'city' => $request->city,
            'country' => $request->country,
            'zip' => $request->zip,
            // New optional fields
            'business_niche' => $request->business_niche,
            'state' => $request->state,
        ];

        // Handle logo upload
        if ($request->hasFile('reseller_logo')) {
            $data['reseller_logo'] = $request->file('reseller_logo')->store('resellers/logos', 'public');
        }

        // Generate sequential employee_id like RE001, RE002, etc.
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
            'employee' => $tenantResult['employee'],
            'message' => 'Reseller registered successfully with company and tenant database'
        ];

    } catch (Exception $e) {
        // Cleanup reseller if tenant creation fails
        if (isset($reseller)) {
            try {
                $reseller->delete();
            } catch (Exception $deleteError) {
                // Log cleanup error but don't throw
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
        'logo' => $reseller->reseller_logo // This copies the same logo path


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
    // ... keep other methods the same ...

    // ... keep other methods the same ...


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
                'phone_number' => $reseller->phone_number,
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
        $reseller = Reseller::withCount('companies')->findOrFail($id);
        return [
            'id' => $reseller->id,
            'name' => $reseller->name,
            'contact_person' => $reseller->contact_person,
            'email' => $reseller->email,
            'phone_number' => $reseller->phone_number,
            'company_count' => $reseller->companies_count ?? 0,
            'reseller_logo' => $reseller->reseller_logo_url,
            'employee_id' => $reseller->employee_id,
        ];
    }

    /** ✅ Update reseller */
    public function updateReseller(Request $request, $id): array
    {
        $reseller = Reseller::findOrFail($id);
        
        $data = [
            'name' => $request->name,
            'contact_person' => $request->contact_person,
            'phone_number' => $request->phone_number ?? $request->phone,
            'email' => $request->email,
        ];

        // Update password if provided
        if ($request->filled('password')) {
            $data['password'] = Hash::make($request->password);
        }

        // Handle logo upload
        if ($request->hasFile('reseller_logo')) {
            // Delete old logo if exists
            if ($reseller->reseller_logo) {
                Storage::disk('public')->delete($reseller->reseller_logo);
            }
            $data['reseller_logo'] = $request->file('reseller_logo')->store('resellers/logos', 'public');

            $this->syncResellerLogoWithCompany($reseller, $data['reseller_logo']);

        }

        $reseller->update($data);

        return [
            'reseller' => $reseller,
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
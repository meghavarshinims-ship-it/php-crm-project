<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ResellerRegistrationRequest;
use App\Http\Requests\ResellerRequest;
use App\Services\ResellerService;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;
use App\Models\Reseller;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\Employee;
use App\Models\Tenant\Company;
use App\Models\Country;
use App\Models\State;
use App\Models\City;
use App\Http\Resources\ResellerResource;


use App\Jobs\SendResellerCreationWelcomeJob;
use Illuminate\Http\Request;
use Exception;

class ResellerController extends Controller
{
    protected ResellerService $resellerService;

    public function __construct(ResellerService $resellerService)
    {
        $this->resellerService = $resellerService;
    }

public function register(Request $request)
{
    try {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:100|unique:resellers,name',
            'email' => 'required|email|unique:resellers,email|unique:users,email',
            'phone_number' => 'required|string|max:20|unique:resellers,phone_number',
            'password' => 'required|string|min:8|confirmed',
            'contact_person' => 'required|string|max:100',
            'reseller_logo' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
            'favicon' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
            'business_name' => 'required|string|max:255',
            'business_phone' => 'required|string|max:20',
            'address' => 'required|string|max:500',
            'city_id' => 'required|exists:cities,id', // Change from city string to city_id
            'state_id' => 'required|exists:states,id', // Change from state string to state_id
            'country_id' => 'required|exists:countries,id', // Change from country string to country_id
            'zip' => 'required|string|max:20',
            'business_niche' => 'nullable|string|max:255',
        ]);
        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }


        $request->merge(['timezone_id' => null]);

        // 🌍 Get location details from IP
        $ip = $request->ip();
        
        // Handle localhost or LAN IPs
        if (in_array($ip, ['::1', '127.0.0.1']) || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.')) {
            // Get your public IP for accurate location
            try {
                $ipResponse = \Illuminate\Support\Facades\Http::withoutVerifying()->timeout(5)->get('https://api.ipify.org?format=json');
                if ($ipResponse->ok()) {
                    $ip = $ipResponse->json()['ip'] ?? $ip;
                } else {
                    $ip = getHostByName(getHostName());
                }
            } catch (\Exception $e) {
                $ip = getHostByName(getHostName());
            }
        }

        $locationDetails = getLocationDetailsBasesOnIP($ip);

        if ($locationDetails && isset($locationDetails['timezone'])) {
            $timezone = \App\Models\Timezone::where('name', $locationDetails['timezone'])->first();
            
            if (!$timezone) {
                $timezone = \App\Models\Timezone::where('name', 'UTC')->first();
            }

            if ($timezone) {
                $request->merge(['timezone_id' => $timezone->id]);
            }
        }

        $result = $this->resellerService->registerReseller($request);

       // Pass the plain password from the request to the job
        SendResellerCreationWelcomeJob::dispatch($result['reseller'], $result['employee'], $request->password);        
        return response()->json([
            'success' => true,
            'message' => 'Reseller registered successfully',
            'data' => [
                'reseller' => [
                    'id' => $result['reseller']->id,
                    'name' => $result['reseller']->name,
                    'email' => $result['reseller']->email,
                    'phone_number' => $result['reseller']->phone_number,
                    'contact_person' => $result['reseller']->contact_person,
                    'employee_id' => $result['reseller']->employee_id,
                    'reseller_logo' => $result['reseller']->getRawOriginal('reseller_logo') ? '/' . $result['reseller']->getRawOriginal('reseller_logo') : null,
                    
                    'favicon' => $result['reseller']->getRawOriginal('favicon') ? '/' . $result['reseller']->getRawOriginal('reseller_logo') : null,
                    // Include new fields in response
                    'business_name' => $result['reseller']->business_name,
                    'business_niche' => $result['reseller']->business_niche,
                    'business_phone' => $result['reseller']->business_phone,
                    'address' => $result['reseller']->address,
                    'city' => $result['reseller']->city,
                    'state' => $result['reseller']->state,
                    'country' => $result['reseller']->country,
                    'zip' => $result['reseller']->zip,
                    
                ],
                
                'company' => [
                    'id' => $result['company']->id,
                    'name' => $result['company']->name,
                    'email' => $result['company']->email,
                    'phone' => $result['company']->phone,
                    'identifier' => $result['company']->identifier,
                    'slug' => $result['company']->slug,
                    'database_name' => $result['company']->database_name,
                    'reseller_id' => $result['company']->reseller_id,
                    'logo' => $result['company']->getRawOriginal('logo') ? '/' . $result['company']->getRawOriginal('logo') : null,
                    'favicon' => $result['company']->getRawOriginal('favicon') ? '/' . $result['company']->getRawOriginal('favicon') : null,
                ],
                'employee' => $result['employee']
            ]
        ], 201);

    } catch (Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Reseller registration failed',
            'error' => $e->getMessage()
        ], 500);
    }
}


public function store(ResellerRequest $request)
{
    try {
        $result = $this->resellerService->createReseller($request);
        
        return response()->json([
            'success' => true,
            'message' => 'Reseller created successfully',
            'data' => [
                'reseller' => [
                    'id' => $result['reseller']->id,
                    'name' => $result['reseller']->name,
                    'email' => $result['reseller']->email,
                    'phone_number' => $result['reseller']->phone_number,
                    'contact_person' => $result['reseller']->contact_person,
                    'employee_id' => $result['reseller']->employee_id,
                    'reseller_logo' => $result['reseller']->getRawOriginal('reseller_logo') ? '/' . $result['reseller']->getRawOriginal('reseller_logo') : null,
                ],
                'company' => [
                    'id' => $result['company']->id,
                    'name' => $result['company']->name,
                    'email' => $result['company']->email,
                    'phone' => $result['company']->phone,
                    'identifier' => $result['company']->identifier,
                    'slug' => $result['company']->slug,
                    'database_name' => $result['company']->database_name,
                    'reseller_id' => $result['company']->reseller_id,
                    'is_reseller' => $result['company']->is_reseller,
                    'logo' => $result['company']->getRawOriginal('logo') ? '/' . $result['company']->getRawOriginal('logo') : null,
                ],
                'employee' => $result['employee']
            ]
        ], 201);
        
    } catch (Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Reseller creation failed',
            'error' => $e->getMessage()
        ], 500);
    }
}
    /** ✅ List all resellers */
public function index(Request $request)
{
    try {
        $limit = $request->has('limit') ? strtolower(trim($request->limit)) : config('crm.limit', 15);
        $lang = $request->input('lang', 'en'); // Add this line
        $result = $this->resellerService->listResellers($request);
        
        // Handle 'all' limit
        if ($limit === 'all') {
            $data = $result instanceof \Illuminate\Database\Eloquent\Collection 
                ? $result 
                : collect($result);
            
            // ONLY ADD THESE 3 LINES
            $customRequest = new \Illuminate\Http\Request();
            $customRequest->merge(['lang' => $lang]);
            $transformedData = ResellerResource::collection($data)->toArray($customRequest);
                
            return response()->json([
                'success' => true,
                'message' => 'Resellers retrieved successfully',
                'data' => $transformedData, // Change from $data->values() to $transformedData
                'meta' => [
                    'current_page' => 1,
                    'last_page' => 1,
                    'per_page' => count($transformedData), // Change from $data->count()
                    'total' => count($transformedData), // Change from $data->count()
                ],
                'links' => [
                    [
                        'url' => null,
                        'label' => '&laquo; Previous',
                        'page' => null,
                        'active' => false
                    ],
                    [
                        'url' => request()->fullUrl(),
                        'label' => '1',
                        'page' => 1,
                        'active' => true
                    ],
                    [
                        'url' => null,
                        'label' => 'Next &raquo;',
                        'page' => null,
                        'active' => false
                    ]
                ]
            ]);
        }

        // Check if the result is already paginated
        if ($result instanceof \Illuminate\Pagination\LengthAwarePaginator) {
            // ONLY ADD THESE 3 LINES
            $customRequest = new \Illuminate\Http\Request();
            $customRequest->merge(['lang' => $lang]);
            $transformedItems = ResellerResource::collection($result->items())->toArray($customRequest);
            
            // Generate proper pagination links
            $links = [];

            // Previous link
            $links[] = [
                'url' => $result->previousPageUrl(),
                'label' => '&laquo; Previous',
                'page' => $result->currentPage() > 1 ? $result->currentPage() - 1 : null,
                'active' => false
            ];

            // Page links
            for ($page = 1; $page <= $result->lastPage(); $page++) {
                $links[] = [
                    'url' => $result->url($page),
                    'label' => (string) $page,
                    'page' => $page,
                    'active' => $page === $result->currentPage()
                ];
            }

            // Next link
            $links[] = [
                'url' => $result->nextPageUrl(),
                'label' => 'Next &raquo;',
                'page' => $result->currentPage() < $result->lastPage() ? $result->currentPage() + 1 : null,
                'active' => false
            ];

            return response()->json([
                'success' => true,
                'message' => 'Resellers retrieved successfully',
                'data' => $transformedItems, // Change from $result->items() to $transformedItems
                'meta' => [
                    'current_page' => $result->currentPage(),
                    'last_page' => $result->lastPage(),
                    'per_page' => $result->perPage(),
                    'total' => $result->total(),
                ],
                'links' => $links
            ]);
        }
        
        // If it's a collection, manually paginate it
        $page = $request->get('page', 1);
        
        $paginatedData = $result instanceof \Illuminate\Database\Eloquent\Collection 
            ? $result->forPage($page, $limit) 
            : collect($result)->forPage($page, $limit);
            
        $total = $result instanceof \Illuminate\Database\Eloquent\Collection 
            ? $result->count() 
            : count($result);
        
        $lastPage = ceil($total / $limit);
        
        // ONLY ADD THESE 3 LINES
        $customRequest = new \Illuminate\Http\Request();
        $customRequest->merge(['lang' => $lang]);
        $transformedData = ResellerResource::collection($paginatedData)->toArray($customRequest);
        
        // Generate proper pagination links for manual pagination
        $baseUrl = request()->url();
        $queryParams = request()->query();
        
        $links = [];

        // Previous link
        $prevUrl = $page > 1 ? $baseUrl . '?' . http_build_query(array_merge($queryParams, ['page' => $page - 1])) : null;
        $links[] = [
            'url' => $prevUrl,
            'label' => '&laquo; Previous',
            'page' => $page > 1 ? $page - 1 : null,
            'active' => false
        ];

        // Page links
        for ($p = 1; $p <= $lastPage; $p++) {
            $pageUrl = $baseUrl . '?' . http_build_query(array_merge($queryParams, ['page' => $p]));
            $links[] = [
                'url' => $pageUrl,
                'label' => (string) $p,
                'page' => $p,
                'active' => $p === (int)$page
            ];
        }

        // Next link
        $nextUrl = $page < $lastPage ? $baseUrl . '?' . http_build_query(array_merge($queryParams, ['page' => $page + 1])) : null;
        $links[] = [
            'url' => $nextUrl,
            'label' => 'Next &raquo;',
            'page' => $page < $lastPage ? $page + 1 : null,
            'active' => false
        ];

        return response()->json([
            'success' => true,
            'message' => 'Resellers retrieved successfully',
            'data' => $transformedData, // Change from $paginatedData->values() to $transformedData
            'meta' => [
                'current_page' => (int)$page,
                'last_page' => $lastPage,
                'per_page' => (int)$limit,
                'total' => $total,
            ],
            'links' => $links
        ]);
        
    } catch (Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch resellers',
            'error' => $e->getMessage()
        ], 500);
    }
}
    /** ✅ Show reseller */
    public function show($id)
    {
        try {
            $result = $this->resellerService->showReseller($id);
            
            return response()->json([
                'success' => true,
                'message' => 'Reseller retrieved successfully',
                'data' => $result
            ]);
            
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Reseller not found',
                'error' => $e->getMessage()
            ], 404);
        }
    }

    /** ✅ Update reseller */
public function update(ResellerRequest $request, $id)
{
    try {
        $result = $this->resellerService->updateReseller($request, $id);
        
        // Refresh the reseller to get latest data
        if (isset($result['reseller'])) {
            $freshReseller = $result['reseller']->fresh();
            $result['reseller'] = $freshReseller;
            $result['reseller']['reseller_logo'] = $freshReseller->getRawOriginal('reseller_logo') ? '/' . $freshReseller->getRawOriginal('reseller_logo') : null;
            $result['reseller']['favicon'] = $freshReseller->getRawOriginal('favicon') ? '/' . $freshReseller->getRawOriginal('favicon') : null;
        }
        
        
        return response()->json([
            'success' => true,
            'message' => 'Reseller updated successfully',
            'data' => $result
        ]);
        
    } catch (Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Update failed',
            'error' => $e->getMessage()
        ], 500);
    }
}

/** ✅ Delete reseller */
public function destroy($id)
{
    try {
        DB::transaction(function () use ($id) {
            // Get the reseller first
            $reseller = Reseller::findOrFail($id);
            
            // Get all companies under this reseller from MASTER database
            $companies = \App\Models\Company::where('reseller_id', $id)->get();

            // Soft delete related employees and companies in MASTER database
            // Use the correct namespace for Employee model or check what it should be
            if (class_exists('App\Models\Employee')) {
                \App\Models\Employee::where('reseller_id', $id)->update(['deleted_at' => now()]);
            } else {
                // If Employee model doesn't exist in App\Models, try alternative approach
                DB::table('employees')->where('reseller_id', $id)->update(['deleted_at' => now()]);
            }

            // Soft delete companies in master database
            \App\Models\Company::where('reseller_id', $id)->update(['deleted_at' => now()]);

            // Now handle tenant databases for each company
            foreach ($companies as $company) {
                $this->softDeleteInTenantDatabase($company->database_name, $id);
            }

            // Finally delete the reseller
            $this->resellerService->deleteReseller($id);
        });

        return response()->json([
            'success' => true,
            'message' => 'Reseller and all related accounts deleted successfully',
            'data' => null
        ]);

    } catch (Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Deletion failed',
            'error' => $e->getMessage()
        ], 500);
    }
}

/**
 * Soft delete records in tenant database using raw SQL approach
 */
private function softDeleteInTenantDatabase($databaseName, $resellerId)
{
    try {
        // Use raw SQL to update records in tenant database
        $tables = ['employees', 'companies', 'users'];
        $timestamp = now()->toDateTimeString();
        
        foreach ($tables as $table) {
            try {
                // Update using fully qualified table name (database.table)
                $affected = DB::update("
                    UPDATE `{$databaseName}`.`{$table}` 
                    SET `deleted_at` = ? 
                    WHERE `reseller_id` = ? AND `deleted_at` IS NULL
                ", [$timestamp, $resellerId]);
                
                \Log::info("Soft deleted {$affected} records from {$databaseName}.{$table} for reseller {$resellerId}");
                
            } catch (Exception $e) {
                // Log but continue with other tables
                \Log::warning("Table {$table} not found or error in tenant database: {$databaseName}", [
                    'error' => $e->getMessage()
                ]);
            }
        }

    } catch (Exception $e) {
        \Log::error("Failed to process tenant database: {$databaseName}", [
            'error' => $e->getMessage(),
            'reseller_id' => $resellerId
        ]);
    }
}
    /** ✅ Dropdown/form data */
    public function add()
    {
        try {
            $result = $this->resellerService->getFormData();
                    $countries = Country::orderBy('name')->get();

            
            return response()->json([
                'success' => true,
                'message' => 'Form data retrieved successfully',
                'data' => $result
            ]);
            
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch form data',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /** ✅ Edit form data */
    public function edit($id)
    {
        try {
            $result = $this->resellerService->showReseller($id);
            
            return response()->json([
                'success' => true,
                'message' => 'Reseller data retrieved successfully',
                'data' => $result
            ]);
            
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Reseller not found',
                'error' => $e->getMessage()
            ], 404);
        }
    }

public function uploadResellerLogo(Request $request, $id)
{
    try {
        $validator = Validator::make($request->all(), [
            'logo' => 'nullable|image',
            'remove_logo' => 'nullable|boolean'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $reseller = Reseller::findOrFail($id);
    
        if (!$request->hasFile('logo') && !$request->boolean('remove_logo')) {
            return response()->json([
                'success' => false,
                'message' => 'No action specified. Please provide either a logo file or set remove_logo to true.'
            ], 422);
        }

        $data = [];

        if ($request->boolean('remove_logo')) {
            if ($reseller->reseller_logo) {
                if (Storage::disk('public')->exists($reseller->reseller_logo)) {
                    Storage::disk('public')->delete($reseller->reseller_logo);
                }
            }
            $data['reseller_logo'] = null;
            
            // Remove company logo from master company
            if ($reseller->companies()->exists()) {
                $company = $reseller->companies()->first();
                if ($company->logo) {
                    if (Storage::disk('public')->exists($company->logo)) {
                        Storage::disk('public')->delete($company->logo);
                    }
                    $company->update(['logo' => null]);
                    
                    // Remove logo from tenant company
                    $this->removeLogoFromTenantCompany($company);
                }
            }
        }

        // Handle logo upload (will override removal if both are sent)
        if ($request->hasFile('logo') && $request->file('logo')->isValid()) {
            
            // Delete old logo if exists
            if ($reseller->reseller_logo && Storage::disk('public')->exists($reseller->reseller_logo)) {
                Storage::disk('public')->delete($reseller->reseller_logo);
            }

            // Store in correct path structure
            $logoPath = $request->file('logo')->store('resellers/logos', 'public');
            $data['reseller_logo'] = $logoPath;

            // Update company logo in master and tenant
            if ($reseller->companies()->exists()) {
                $company = $reseller->companies()->first();
                if ($company->logo && Storage::disk('public')->exists($company->logo)) {
                    Storage::disk('public')->delete($company->logo);
                }
                $company->update(['logo' => $logoPath]);
                
                // Update logo in tenant company
                $this->updateLogoInTenantCompany($company, $logoPath);
            }
        }

        // Update reseller
        if (!empty($data)) {
            $reseller->update($data);
        }

        $reseller->refresh();

        return response()->json([
            'success' => true,
            'message' => 'Reseller logo updated successfully',
            'data' => [
                'logo_path' => $reseller->getRawOriginal('reseller_logo') ? '/' . $reseller->getRawOriginal('reseller_logo') : null
            ]
        ]);

    } catch (Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Failed to update reseller logo',
            'error' => $e->getMessage()
        ], 500);
    }
}

public function getCountries()
{
    try {
        $countries = Country::orderBy('name')->get();
        
        return response()->json([
            'success' => true,
            'message' => 'Countries retrieved successfully',
            'data' => $countries
        ]);
        
    } catch (Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch countries',
            'error' => $e->getMessage()
        ], 500);
    }
}

/**
 * Get states for a country
 */
public function getStates($country_id)
{
    try {
        $states = State::where('country_id', $country_id)
            ->orderBy('name')
            ->get();
            
        return response()->json([
            'success' => true,
            'message' => 'States retrieved successfully',
            'data' => $states
        ]);
        
    } catch (Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch states',
            'error' => $e->getMessage()
        ], 500);
    }
}

/**
 * Get cities for a state
 */
public function getCities($state_id)
{
    try {
        $cities = City::where('state_id', $state_id)
            ->orderBy('name')
            ->get();
            
        return response()->json([
            'success' => true,
            'message' => 'Cities retrieved successfully',
            'data' => $cities
        ]);
        
    } catch (Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch cities',
            'error' => $e->getMessage()
        ], 500);
    }
}
}         
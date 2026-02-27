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
use Illuminate\Validation\Rule;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use App\Models\Timezone;
use App\Jobs\SendCompanyRegistrationWelcomeJob;
use App\Jobs\SendCompanyCreationWelcomeJob;
use Illuminate\Support\Str; // ✅ ADDED THIS IMPORT
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class CompanyController extends Controller

{
    protected TenantService $tenantService;
    protected CompanyService $companyService;
    protected string $type; // send | resend
    protected ?string $ipAddress;
    protected ?string $userAgent;
    protected ?string $url;

    public function __construct(
        TenantService $tenantService,
        CompanyService $companyService,
        string $type = 'send', // send | resend
        ?string $ipAddress = null,
        ?string $userAgent = null,
        ?string $url = null
    )
    {
        $this->tenantService = $tenantService;
        $this->companyService = $companyService;
        $this->type = $type;
        $this->ipAddress = $ipAddress;
        $this->userAgent = $userAgent;
        $this->url = $url;
        
    }

    public function register(Request $request): JsonResponse
    {
        try {

            // $identifier = explode('.', $request->getHost())[0];

            // if ($identifier !== 'crm' && $identifier !== 'localhost') {
            //     return response()->json(['message' => 'You can not register company'], 400);
            // }

            $request->merge(['timezone_id' => null]);


            $company = \App\Models\Company::where('id', $request->company_id)->first();

            if (!$company) {
                return response()->json([
                    'success' => false,
                    'message' => 'No account found with this details',
                ], 404);
            }
            $companyData = $request->only(['name', 'email', 'phone', 'address', 'identifier', 'country_code', 'category_id', 'crm_type']);
            $companyData = array(
                'id' => $company->id,
                'name' => $company->name,
                'email' => $company->email,
                'phone' => $company->phone,
                'identifier' => $company->identifier,
                'country_code' => $company->country_code,
                'category_id' => $company->category_id,
                'crm_type' => $company->crm_type
            );
            $ip = $request->ip();
            //  \Log::error('Company creation failed: ' . $companyData);
            // Handle localhost or LAN IPs
            if (in_array($ip, ['::1', '127.0.0.1']) || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.')) {
                // Get your public IP for accurate location
                $ipResponse = \Illuminate\Support\Facades\Http::withoutVerifying()->timeout(5)->get('https://api.ipify.org?format=json');
                if ($ipResponse->ok()) {
                    $ip = $ipResponse->json()['ip'] ?? $ip;
                } else {
                    // fallback to machine’s LAN IP
                    $ip = getHostByName(getHostName());
                }
            }

            $locationDetails = getLocationDetailsBasesOnIP($ip);

            // $userData = $request->only(['name', 'email', 'password']);
            $userData = array(
                'name' => $company->name,
                'email' => $company->email,
                'password' => $company->password
            );

            $employeeData = [
                "password" => $company->password,
                "work_email" => $company->email,
                "username" => $company->identifier,
                "first_name" => ucfirst(strtolower($company->name)),
                "mobile_no" => $company->phone,
                "job_title" => "CEO"
            ];
            if ($locationDetails) {
                $timezone = Timezone::where('name', $locationDetails['timezone'])->first();

                if (!$timezone) {
                    $timezone = Timezone::where('name', 'UTC')->first();
                }

                $companyData['timezone_id'] = $timezone->id  ?? NULL;
                $employeeData['timezone_id'] = $timezone->id  ?? NULL;
            }

            $result = $this->tenantService->createCompanyWithTenant($companyData, $userData, $employeeData);

            //Send welcome email
            SendCompanyRegistrationWelcomeJob::dispatch($result['company'], $result['user'], $result['employee']);



            //Switch to tenant DB and return auth response
             // This facilitates auto-login on the frontend
             $this->tenantService->switchToTenantDatabase($result['company']);
             
             return $this->buildAuthResponse($result['employee'], $result['company']);

             
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Company registration failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function validateRegistration(CompanyRegistrationRequest $request): JsonResponse
    {
        try {
            $request->merge(['timezone_id' => null]);
            $companyData = $request->only(['name', 'email', 'phone', 'address', 'identifier', 'country_code', 'category_id', 'crm_type', 'password']);

            // Get IP and location details
            $ip = $request->ip();
            if (in_array($ip, ['::1', '127.0.0.1']) || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.')) {
                try {
                    // Reduce timeout to 2 seconds to fail faster
                    $ipResponse = \Illuminate\Support\Facades\Http::withoutVerifying()->timeout(2)->get('https://api.ipify.org?format=json');
                    if ($ipResponse->ok()) {
                        $ip = $ipResponse->json()['ip'] ?? $ip;
                    } else {
                        // Fallback if service returns non-200
                        $ip = '127.0.0.1';
                    }
                } catch (\Exception $e) {
                    // Log warning but continue registration
                    Log::warning('Failed to fetch external IP during registration: ' . $e->getMessage());
                    // Fallback to localhost or request IP
                    $ip = '127.0.0.1';
                }
            }

            $locationDetails = getLocationDetailsBasesOnIP($ip);

            if ($locationDetails) {
                $timezone = Timezone::where('name', $locationDetails['timezone'])->first();
                if (!$timezone) {
                    $timezone = Timezone::where('name', 'UTC')->first();
                }
                $companyData['timezone_id'] = $timezone->id ?? NULL;
            }

            // Set company status to pending (not active yet)
            $companyData['status'] = 'inactive';
            $companyData['email_verified_at'] = null;
            $slug = Str::slug($companyData['name']);
            $companyData['slug'] = $slug;
            $companyData['password'] = Hash::make($request->password);
            // Create company record ONLY (no tenant database yet)
            $company = \App\Models\Company::create($companyData);

            // Generate and store verification token
            $verification = \App\Models\EmailVerification::createForCompany($company->id, 48);

            // 🚀 Dispatch activation email job (JOB handles audit)
                    \App\Jobs\SendCompanyActivationEmailJob::dispatch(
                        $company,
                        $verification,
                        'send', // first signup mail
                        $request->ip(),
                        $request->userAgent(),
                        $request->fullUrl()
                    );

            // $company->audits()->create([
            //     'event' => 'activation_email_sent',
            //     'ip_address' => $request->ip(),
            //     'user_agent' => $request->userAgent(),
            //     'url' => $request->fullUrl(),
            //     'old_values' => [],
            //     'new_values' => ['email' => $company->email, 'token_expires_in' => 48],
            // ]);
            Log::info('Company registered with email verification', [
                'company_id' => $company->id,
                'company_email' => $company->email,
            ]);

            // Validate the request data
            // If we reach here, validation has passed
            return response()->json([
                'valid' => true,
                'message' => 'Validation successful'
            ]);
        } catch (\Exception $e) {
            // Log warning but continue registration
            Log::warning('Failed to fetch external IP during registration: ' . $e->getMessage());
            return response()->json([
                'valid' => false,
                'message' => $e
            ]);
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

    public function checkEmail(Request $request): JsonResponse
    {
        $email = $request->input('email');
        if (!$email) {
            return response()->json(['available' => false, 'message' => 'Email is required'], 400);
        }

        // Check companies, users, and employees
        $existsCompany = \App\Models\Company::where('email', $email)->exists();
        $existsEmployee = \App\Models\MasterEmployee::where('work_email', $email)->exists();

        $available = !($existsCompany || $existsEmployee);

        return response()->json([
            'available' => $available,
            'email' => $email,
            'message' => $available ? null : 'An account with this email already exists'
        ]);
    }

    public function checkName(Request $request): JsonResponse
    {
        $name = $request->input('name');
        if (!$name) {
            return response()->json(['available' => false, 'message' => 'Company name is required'], 400);
        }

        $exists = \App\Models\Company::where('name', $name)->exists();

        return response()->json([
            'available' => !$exists,
            'name' => $name,
            'message' => !$exists ? null : 'Company name taken. Try a different one'
        ]);
    }

    /**
     * Register company with email verification (NEW FLOW)
     * Step 1: Create company with pending status and send activation email
     */
    public function registerWithEmailVerification(CompanyRegistrationRequest $request): JsonResponse
    {
        try {
            $request->merge(['timezone_id' => null]);
            $companyData = $request->only(['name', 'email', 'phone', 'address', 'identifier', 'country_code', 'category_id', 'crm_type']);

            // Get IP and location details
            $ip = $request->ip();
            if (in_array($ip, ['::1', '127.0.0.1']) || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.')) {
                try {
                    // Reduce timeout to 2 seconds to fail faster
                    $ipResponse = \Illuminate\Support\Facades\Http::withoutVerifying()->timeout(2)->get('https://api.ipify.org?format=json');
                    if ($ipResponse->ok()) {
                        $ip = $ipResponse->json()['ip'] ?? $ip;
                    } else {
                        // Fallback if service returns non-200
                        $ip = '127.0.0.1';
                    }
                } catch (\Exception $e) {
                    // Log warning but continue registration
                    Log::warning('Failed to fetch external IP during registration: ' . $e->getMessage());
                    // Fallback to localhost or request IP
                    $ip = '127.0.0.1';
                }
            }

            $locationDetails = getLocationDetailsBasesOnIP($ip);

            if ($locationDetails) {
                $timezone = Timezone::where('name', $locationDetails['timezone'])->first();
                if (!$timezone) {
                    $timezone = Timezone::where('name', 'UTC')->first();
                }
                $companyData['timezone_id'] = $timezone->id ?? NULL;
            }

            // Set company status to pending (not active yet)
            $companyData['status'] = 'inactive';
            $companyData['email_verified_at'] = null;
            $slug = Str::slug($companyData['name']);
            $companyData['slug'] = $slug;
            // Create company record ONLY (no tenant database yet)
            $company = \App\Models\Company::create($companyData);

            // Generate and store verification token
            $verification = \App\Models\EmailVerification::createForCompany($company->id, 48);

            // 🚀 Dispatch activation email job (JOB handles audit)
                \App\Jobs\SendCompanyActivationEmailJob::dispatch(
                    $company,
                    $verification,
                    'send', // first signup mail
                    $request->ip(),
                    $request->userAgent(),
                    $request->fullUrl()
                );
  
            // Audit Log: Activation Email Sent
            // $company->audits()->create([
            //     'event' => 'activation_email_sent',
            //     'ip_address' => $request->ip(),
            //     'user_agent' => $request->userAgent(),
            //     'url' => $request->fullUrl(),
            //     'old_values' => [],
            //     'new_values' => ['email' => $company->email, 'token_expires_in' => 48],
            // ]);

            Log::info('Company registered with email verification', [
                'company_id' => $company->id,
                'company_email' => $company->email,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Activation email sent. Please check your inbox to verify your email address.',
                'data' => [
                    'company' => [
                        'id' => $company->id,
                        'name' => $company->name,
                        'email' => $company->email,
                        'status' => $company->status,
                        'email_verified_at' => $company->email_verified_at,
                    ],
                    'verification_sent' => true,
                    'expires_in_hours' => 48,
                ]
            ], 201);
        } catch (Exception $e) {
            Log::error('Company registration with email verification failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Company registration failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Activate account via email verification token
     * Step 2: Validate token and mark email as verified
     */
    public function activateAccount(Request $request): JsonResponse
    {
        try {
            $token = $request->input('token');

            if (!$token) {
                return response()->json([
                    'success' => false,
                    'message' => 'Activation token is required',
                ], 400);
            }

            // Find and validate token
            $verification = \App\Models\EmailVerification::findValidToken($token);

            if (!$verification) {
                // Check if token exists but expired
                $expiredVerification = \App\Models\EmailVerification::where('token', $token)->first();

                if ($expiredVerification) {
                    // Audit Log: Activation Link Expired
                    if ($expiredVerification->company) {
                        try {
                            $expiredVerification->company->audits()->create([
                                'event' => 'activation_link_expired',
                                'ip_address' => $request->ip(),
                                'user_agent' => $request->userAgent(),
                                'url' => $request->fullUrl(),
                                'old_values' => [],
                                'new_values' => ['token' => $token, 'email' => $expiredVerification->company->email],
                            ]);
                        } catch (\Exception $e) {
                             // Ignore audit failure
                        }
                    }

                    return response()->json([
                        'success' => false,
                        'message' => 'Activation link has expired.',
                        'error_code' => 'TOKEN_EXPIRED',
                        'data' => [
                            'can_resend' => true,
                            'company_email' => $expiredVerification->company->email ?? null,
                        ]
                    ], 410);
                }

                return response()->json([
                    'success' => false,
                    'message' => 'Invalid activation token',
                    'error_code' => 'INVALID_TOKEN',
                ], 404);
            }

            // Get company
            $company = $verification->company;

            if (!$company) {
                return response()->json([
                    'success' => false,
                    'message' => 'Company not found',
                ], 404);
            }

            // Check if already verified
            if ($company->email_verified_at) {
                return response()->json([
                    'success' => true,
                    'message' => 'Email already verified. You can proceed to create your workspace.',
                    'data' => [
                        'company' => [
                            'id' => $company->id,
                            'email_verified_at' => $company->email_verified_at,
                            'status' => $company->status,
                        ],
                        'redirect_to' => '/create-workspace',
                        'already_verified' => true,
                    ]
                ]);
            }

            // Mark email as verified
            $company->email_verified_at = now();
            $company->status = 'active'; // Changed from 'pending' to 'verified' (not 'active' yet)
            $company->save();

            // Delete the verification token
            $verification->delete();

            Log::info('Company email verified successfully', [
                'company_id' => $company->id,
                'company_email' => $company->email,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Email verified successfully. You can now create your workspace.',
                'data' => [
                    'company' => [
                        'id' => $company->id,
                        'name' => $company->name,
                        'email' => $company->email,
                        'email_verified_at' => $company->email_verified_at,
                        'status' => $company->status,
                    ],
                    'redirect_to' => '/create-workspace',
                ]
            ]);
        } catch (Exception $e) {
            Log::error('Account activation failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Account activation failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Resend activation email
     */
    public function resendActivation(Request $request): JsonResponse
    {
        try {
            $email = $request->input('email');

            $requestType = $request->input('type', 'signup');

            if (!$email) {
                return response()->json([
                    'success' => false,
                    'message' => 'Email is required',
                ], 400);
            }

            // Find company by email
            $company = \App\Models\Company::where('email', $email)->first();

            if (!$company) {
                return response()->json([
                    'success' => false,
                    'message' => 'No account found with this email address',
                ], 404);
            }

            // Check if already verified
            if ($company->email_verified_at) {
                return response()->json([
                    'success' => false,
                    'message' => 'Email already verified.',
                    'data' => [
                        'redirect_to' => '/create-workspace',
                    ]
                ], 400);
            }

            // Generate new verification token (this will delete old ones)
            $verification = \App\Models\EmailVerification::createForCompany($company->id, 48);
            
             /**
                 * Decide job type:
                 * send     -> first time signup mail
                 * resend   -> user manually clicked resend
                 * expired  -> token expired resend
                 */
            $jobType = $requestType === 'expired' ? 'expired' : 'resend';

            // Send activation email
            \App\Jobs\SendCompanyActivationEmailJob::dispatch(
                $company,
                $verification,
                $jobType,
                $request->ip(),
                $request->userAgent(),
                $request->fullUrl()
            );

            // Audit Log: Activation Email Resent
            // $company->audits()->create([
            //     'event' => 'activation_email_resent',
            //     'ip_address' => $request->ip(),
            //     'user_agent' => $request->userAgent(),
            //     'url' => $request->fullUrl(),
            //     'old_values' => [],
            //     'new_values' => ['email' => $company->email, 'token_expires_in' => 48],
            // ]);


            if($requestType == 'expired'){
                    Log::info('Expired activation email resent', [
                        'company_id' => $company->id,
                        'company_email' => $company->email,
                    ]);
            } else {

                Log::info('Activation email resent', [
                    'company_id' => $company->id,
                    'company_email' => $company->email,
                ]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Activation email resent successfully. Please check your inbox.',
                'data' => [
                    'verification_sent' => true,
                    'expires_in_hours' => 48,
                ]
            ]);
        } catch (Exception $e) {
            Log::error('Resend activation failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to resend activation email',
                'error' => $e->getMessage()
            ], 500);
        }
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
    public function list(Request $request): JsonResponse
    {
        try {
            $limit = $request->input('limit', config('crm.limit', 10));
            $lang = $request->input('lang', 'en');
            $translate = $lang !== 'en';

            // 1. Prepare Base Query (Filters only, NO sorting/eager loading yet)
            // We use DB::table to avoid Eloquent overhead for the base query
            $baseQuery = DB::table('companies as c')
                ->whereNull('c.deleted_at')
                ->whereIn('c.status', ['active', 'inactive', 'suspended']);

            // Apply Filters to Base Query
            if ($request->filled('search')) {
                $search = $request->search;
                $baseQuery->where(function ($query) use ($search) {
                    $query->where('c.name', 'like', "%{$search}%")
                        ->orWhere('c.email', 'like', "%{$search}%")
                        ->orWhere('c.contact_person', 'like', "%{$search}%")
                        ->orWhere('c.reseller_id', 'like', "%{$search}%")
                        // We need to join resellers here if searching by reseller name, 
                        // but normally we'd avoid joins in base query if possible. 
                        // For correctness with search, we must join.
                        ->orWhereExists(function ($sub) use ($search) {
                            $sub->select(DB::raw(1))
                                ->from('resellers as r')
                                ->whereColumn('r.id', 'c.reseller_id')
                                ->where('r.name', 'like', "%{$search}%");
                        });
                });
            }

            if ($request->filled('reseller_id')) {
                $baseQuery->where('c.reseller_id', $request->reseller_id)
                    ->where('c.is_reseller', '!=', 1);
            }

            // 2. Prepare Data Query (Clone base, add Selects, Joins, Sorting)
            $dataQuery = clone $baseQuery;

            // Add necessary joins for data retrieval
            // We use a subquery for employee count to avoid GROUP BY issues with full data selection
            $employeeCountSub = DB::table('employees as e')
                ->select(DB::raw('count(*)'))
                ->whereColumn('e.company_id', 'c.id')
                ->where('e.is_active', 1)
                ->where('e.record_status', 1);

            $dataQuery->leftJoin('resellers as r', 'r.id', '=', 'c.reseller_id')
                ->select(
                    'c.id',
                    'c.name',
                    'c.email',
                    'c.contact_person',
                    'c.phone',
                    'c.reseller_id',
                    'c.is_reseller',
                    'c.email_verified_at',
                    'c.package',
                    'c.status',
                    'c.logo',
                    'c.created_at',
                    'r.name as reseller_name'
                )
                ->selectSub($employeeCountSub, 'employee_count');

            // Sorting
            $sortMap = [
                'company_name' => 'c.name',
                'company_email' => 'c.email',
                'contact_person' => 'c.contact_person',
                'mobile_number' => 'c.phone',
                'reseller_name' => 'r.name',
                'user_count' => 'employee_count',
                'status' => 'c.status',
                'created_at' => 'c.created_at',
            ];

            $sortBy = $request->get('sort_by', 'created_at');
            $sortColumn = $sortMap[$sortBy] ?? 'c.created_at';
            $sortOrder = $request->get('sort_order', 'desc');

            $dataQuery->orderBy($sortColumn, $sortOrder);

            // Ensure unique sort for stable cursor pagination
            if ($sortColumn !== 'c.id') {
                $dataQuery->orderBy('c.id', 'desc');
            }

            // 3. Execute Strategies
            // Handle "all" limit
            if ($limit === 'all') {
                $companies = $dataQuery->get();
                $totalCompanies = $companies->count();

                $items = $companies->map(function ($company) use ($lang) {
                    return $this->transformCompany($company, $lang);
                });

                return response()->json([
                    'code'    => 200,
                    'message' => 'Companies retrieved successfully',
                    'data'    => $items,
                    'meta'    => [
                        'per_page'     => $totalCompanies,
                        'next_cursor'  => null,
                        'prev_cursor'  => null,
                        'has_more'     => false,
                        'total_companies' => $totalCompanies,
                        'total'        => $totalCompanies,
                        'current_page' => 1,
                        'last_page'    => 1,
                    ],
                    'links' => [
                        'next' => null,
                        'prev' => null,
                    ],
                ], 200);
            }

            // Execute Pagination (Standard or Cursor)
            if ($request->has('page')) {
                // Standard Pagination
                $companies = $dataQuery->paginate((int)$limit);
                $totalCompanies = $companies->total();
            } else {
                // Cursor Pagination
                $companies = $dataQuery->cursorPaginate((int)$limit);

                // 4. Execute Count Strategy (Only needed for cursor pagination)
                // Smart Counting
                $isFirstPage = empty($request->cursor);

                // We can't easily rely on SystemCount for filtered queries or if it doesn't exist for Companies
                // So we fallback to baseQuery count for now, but structurally we match the logic.

                // If we are on the first page and we got less than limit items, we know the total.
                if ($isFirstPage && !$companies->hasMorePages()) {
                    $totalCompanies = $companies->count();
                } else {
                    // Optimization: Use the BASE query (no eager loads/sorts) for pure counting
                    $totalCompanies = $baseQuery->count();
                }
            }

            // Transform Data
            $items = collect($companies->items())->map(function ($company) use ($lang) {
                return $this->transformCompany($company, $lang);
            });

            return response()->json([
                'code'    => 200,
                'message' => 'Companies retrieved successfully',
                'data'    => $items,
                'meta'    => [
                    'per_page'    => $companies->perPage(),
                    'next_cursor' => method_exists($companies, 'nextCursor') ? $companies->nextCursor()?->encode() : null,
                    'prev_cursor' => method_exists($companies, 'previousCursor') ? $companies->previousCursor()?->encode() : null,
                    'has_more'    => method_exists($companies, 'hasMorePages') ? $companies->hasMorePages() : ($companies->currentPage() < $companies->lastPage()),
                    'total_companies' => (int) $totalCompanies,
                    'total'       => (int) $totalCompanies,
                    'current_page' => method_exists($companies, 'currentPage') ? $companies->currentPage() : null,
                    'last_page'    => method_exists($companies, 'lastPage') ? $companies->lastPage() : null,
                ],
                'links'   => [
                    'next' => $companies->nextPageUrl(),
                    'prev' => $companies->previousPageUrl(),
                ],
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch companies',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    private function transformCompany($company, $lang)
    {
        $logoUrl = $this->formatLogoUrl($company->logo);
        $isEmailVerified = false;

        if ($company) {
            $isEmailVerified = 
                !is_null($company->email_verified_at) ||
                !is_null($company->reseller_id);
        }
        return [
            'company_id'     => $company->id,
            'company_name'   => $company->name ? \App\Helpers\DynamicTranslator::auto_translate($company->name, $lang) : '',
            'company_email'  => $company->email,
            'contact_person' => $company->contact_person ? \App\Helpers\DynamicTranslator::auto_translate($company->contact_person, $lang) : '',
            'mobile_number'  => $company->phone ? '+' . $company->phone : null,
            'reseller_id'    => $company->reseller_id,
            'reseller_name'  => $company->reseller_name ? \App\Helpers\DynamicTranslator::auto_translate($company->reseller_name, $lang) : '',
            'package'        => $company->package,
            'user_count'     => $company->employee_count,
            'status'         => $company->status ? \App\Helpers\DynamicTranslator::auto_translate($company->status, $lang) : '',
            'logo'           => $logoUrl,
            'created_at'     => $company->created_at,
            'is_email_verified' => $isEmailVerified,

            // For translation display
            'status_display' => $company->status ? \App\Helpers\DynamicTranslator::auto_translate($company->status, $lang) : '',
            'package_display' => $company->package ? \App\Helpers\DynamicTranslator::auto_translate($company->package, $lang) : '',
        ];
    }

    private function formatLogoUrl($logoValue): ?string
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
        if (strpos($logoValue, 'company-logos/') !== false) {
            $logoUrl = asset('storage/' . $logoValue);
            \Log::debug('formatLogoUrl: Converted storage path to URL', ['path' => $logoValue, 'url' => $logoUrl]);
            return $logoUrl;
        }

        // For any other string, assume it's a storage path
        $logoUrl = asset('storage/' . $logoValue);
        \Log::debug('formatLogoUrl: Default conversion', ['path' => $logoValue, 'url' => $logoUrl]);
        return $logoUrl;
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
    /**
     * Create workspace after email verification (NEW FLOW)
     * Step 3: Create tenant database and workspace (requires verified email)
     */
    public function createWorkspace(Request $request): JsonResponse
    {
        try {
            // Validate company_id
            $companyId = $request->input('company_id');

            if (!$companyId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Company ID is required',
                ], 400);
            }

            // Find company
            $company = \App\Models\Company::find($companyId);

            if (!$company) {
                return response()->json([
                    'success' => false,
                    'message' => 'Company not found',
                ], 404);
            }

            // Check if email is verified
            if (!$company->email_verified_at) {
                return response()->json([
                    'success' => false,
                    'message' => 'Email not verified. Please verify your email before creating workspace.',
                    'error_code' => 'EMAIL_NOT_VERIFIED',
                    'data' => [
                        'can_resend' => true,
                        'company_email' => $company->email,
                    ]
                ], 403);
            }

            // Check if workspace already created
            if ($company->status === 'active' && $company->database_name) {
                return response()->json([
                    'success' => false,
                    'message' => 'Workspace already created for this company.',
                    'data' => [
                        'redirect_to' => '/sign-in',
                        'company_url' => $this->tenantService->generateCompanyUrl($company->identifier),
                    ]
                ], 400);
            }

            // Prepare employee data
            $employeeData = [
                "password" => Hash::make($request->password),
                "work_email" => $company->email,
                "username" => $company->identifier,
                "first_name" => ucfirst(strtolower($request->name ?? $company->name)),
                "mobile_no" => $company->phone,
                "job_title" => "CEO",
                "timezone_id" => $company->timezone_id,
            ];

            // Create tenant database and employee
            $result = $this->tenantService->createTenantForExistingCompany($company, $employeeData);

            // Mark company as active
            $company->status = 'active';
            $company->save();

            // Send welcome email
            SendCompanyCreationWelcomeJob::dispatch($result['company'], $result['employee'], $request->password);

            Log::info('Workspace created successfully', [
                'company_id' => $company->id,
                'company_email' => $company->email,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Workspace created successfully. Welcome email sent.',
                'data' => [
                    'company' => [
                        'id' => $result['company']->id,
                        'name' => $result['company']->name,
                        'identifier' => $result['company']->identifier,
                        'company_url' => $result['company']->identifier_url,
                        'crm_type' => $result['company']->crm_type,
                        'status' => $result['company']->status,
                    ],
                    'employee' => $result['employee'],
                    'redirect_to' => '/sign-in',
                ]
            ], 201);
        } catch (Exception $e) {
            Log::error('Workspace creation failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Workspace creation failed',
                'error' => $e->getMessage()
            ], 500);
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
                'email' => 'required|email|unique:companies,email|unique:users,email|unique:employees,work_email',
                'phone' => 'required|string|max:20',
                'address' => 'nullable|string',
                'identifier' => 'nullable|string|unique:companies,identifier|alpha_dash|max:50',
                'country_code' => 'nullable|string|max:5',
                'crm_type' => 'nullable|string',
                'contact_person' => 'nullable|string|max:255',
                'status' => 'nullable|string|in:active,inactive,suspended',
                'timezone_id' => 'nullable|integer',
                'reseller_id' => 'nullable|integer|exists:resellers,id',
                'is_reseller' => 'nullable|boolean',
                'password' => 'required|string',
                'logo' => 'nullable|image',
                'favicon' => 'nullable|image'
            ], [
                'email.unique' => 'An account with this email already exists',
                'name.unique' => 'Company name taken. Try a different one',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'success' => false,
                    'message' => $validator->errors()->first(),
                    'errors' => $validator->errors()->toArray()
                ], 422);
            }

            $validated = $validator->validated();

            // Handle logo upload - store only the path, NOT the full URL
            $logoPath = null;
            if ($request->hasFile('logo') && $request->file('logo')->isValid()) {
                $logoFile = $request->file('logo');
                $logoPath = $logoFile->store('company-logos', 'public');
            }

            // Add logo PATH (not URL) to validated data
            $validated['logo'] = $logoPath;

            $faviconPath = null;
            if ($request->hasFile('favicon') && $request->file('favicon')->isValid()) {
                $faviconFile = $request->file('favicon');
                $faviconPath = $faviconFile->store('company-favicons', 'public');
            }

            // Add favicon path (not URL) to validated data
            $validated['favicon'] = $faviconPath;

            // 🌍 Get location details from IP
            $ip = $request->ip();

            // Handle localhost or LAN IPs
            if (in_array($ip, ['::1', '127.0.0.1']) || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.')) {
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

            $locationDetails = function_exists('getLocationDetailsBasesOnIP')
                ? getLocationDetailsBasesOnIP($ip)
                : null;

            $timezone = null;
            if ($locationDetails && isset($locationDetails['timezone'])) {
                $timezone = Timezone::where('name', $locationDetails['timezone'])->first();
            }

            if (!$timezone) {
                $timezone = Timezone::where('name', 'UTC')->first();
            }

            if ($timezone) {
                $validated['timezone_id'] = $timezone->id;
            } else {
                // Final fallback to first record if UTC missing
                $validated['timezone_id'] = Timezone::value('id');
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
            SendCompanyCreationWelcomeJob::dispatch($result['company'], $result['employee'], $validated['password']);

            // Generate full URL for response only (not for storage)
            $companyLogo = $result['company']->logo;
            if (!empty($companyLogo) && !str_contains($companyLogo, 'http')) {
                // If it's a path, convert to full URL
                $companyLogo = asset('storage/' . $companyLogo);
            }

            $companyFavicon = $result['company']->favicon;
            if (!empty($companyFavicon) && !str_contains($companyFavicon, 'http')) {
                // If it's a path, convert to full URL
                $companyFavicon = asset('storage/' . $companyFavicon);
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
                        'favicon' => $companyFavicon,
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

            $validator = Validator::make($request->all(), [
                'name' => 'sometimes|string|max:255',
                // 'email' => 'sometimes|email|unique:companies,email,' . $id,
                'phone' => 'sometimes|string|max:20',
                'address' => 'nullable|string',
                // 'identifier' => 'sometimes|string|unique:companies,identifier,' . $id . '|alpha_dash|max:50',
                'country_code' => 'nullable|string|max:5',
                'crm_type' => 'nullable|string',
                'contact_person' => 'nullable|string|max:255',
                'status' => 'nullable|string|in:active,inactive,suspended',
                'timezone_id' => 'nullable|integer',
                'logo' => 'nullable|image',
                'favicon' => 'nullable|image',
                'remove_logo' => 'nullable|boolean'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()->toArray()
                ], 422);
            }

            $validated = $validator->validated();

            // Handle timezone fallback
            if (empty($validated['timezone_id']) || !Timezone::where('id', $validated['timezone_id'])->exists()) {
                $fallbackTimezone = Timezone::where('name', 'UTC')->first() ?? Timezone::first();
                $validated['timezone_id'] = $fallbackTimezone->id;
            }

            $data = [
                'name' => $validated['name'] ?? $company->name,
                // 'email' => $validated['email'] ?? $company->email,
                'phone' => $validated['phone'] ?? $company->phone,
                'address' => $validated['address'] ?? $company->address,
                'country_code' => $validated['country_code'] ?? $company->country_code,
                'crm_type' => $validated['crm_type'] ?? $company->crm_type,
                'timezone_id' => $validated['timezone_id'] ?? $company->timezone_id,
                'status' => $validated['status'] ?? $company->status,
                'contact_person' => $validated['contact_person'] ?? $company->contact_person,
            ];

            // Handle identifier if name changed
            if (isset($validated['name']) && $validated['name'] !== $company->name) {
                $data['slug'] = Str::slug($validated['name']);
                //$data['identifier'] = $validated['identifier'] ?? $this->generateUniqueSubdomain($data['slug']);
            }

            // Handle logo upload/removal - SIMPLE like reseller
            if ($request->has('remove_logo') && $request->boolean('remove_logo')) {
                // Delete old logo if exists

                if ($company->logo) {
                    $logoPath = $this->extractLogoPath($company->logo);
                    if (Storage::disk('public')->exists($logoPath)) {
                        Storage::disk('public')->delete($logoPath);
                    }
                }
                $data['logo'] = null;
            } elseif ($request->hasFile('logo') && $request->file('logo')->isValid()) {
                // Delete old logo if exists
                if ($company->logo) {
                    $oldLogoPath = $this->extractLogoPath($company->logo);
                    if (Storage::disk('public')->exists($oldLogoPath)) {
                        Storage::disk('public')->delete($oldLogoPath);
                    }
                }

                // Store new logo
                $logoPath = $request->file('logo')->store('company-logos', 'public');
                $data['logo'] = $logoPath;
            }

            if ($request->has('remove_favicon') && $request->boolean('remove_favicon')) {

                // Delete old favicon
                if ($company->favicon) {
                    $faviconPath = $this->extractLogoPath($company->favicon);
                    if (Storage::disk('public')->exists($faviconPath)) {
                        Storage::disk('public')->delete($faviconPath);
                    }
                }

                $data['favicon'] = null;
            }

            if ($request->hasFile('favicon') && $request->file('favicon')->isValid()) {

                // Delete old favicon
                if ($company->favicon) {
                    $oldFaviconPath = $this->extractLogoPath($company->favicon);
                    if (Storage::disk('public')->exists($oldFaviconPath)) {
                        Storage::disk('public')->delete($oldFaviconPath);
                    }
                }

                // Store new favicon
                $faviconPath = $request->file('favicon')->store('company-favicons', 'public');

                $data['favicon'] = $faviconPath;
            }
            // If no logo changes, logo field won't be in $data, so it preserves current value

            // SIMPLE UPDATE - just like reseller
            $company->update($data);

            // Get fresh instance
            $updatedCompany = $company->fresh();
            $this->tenantService->setupTenantDatabaseForCompanyUpdate($updatedCompany);


            // Format logo URL for response
            $logoUrl = $this->formatLogoUrl($updatedCompany->logo);

            return response()->json([
                'success' => true,
                'message' => 'Company updated successfully',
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
                        'logo' => $logoUrl,
                        'updated_at' => $updatedCompany->updated_at
                    ]
                ]
            ]);
        } catch (Exception $e) {
            \Log::error('Company update failed: ' . $e->getMessage(), [
                'company_id' => $id,
                'request_data' => $request->all(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Company update failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Generate unique subdomain (if you need this method in controller)
     */
    private function generateUniqueSubdomain($baseSlug): string
    {
        $identifier = $baseSlug;
        $counter = 1;

        while (MasterCompany::where('identifier', $identifier)->exists()) {
            $identifier = $baseSlug . '-' . $counter;
            $counter++;
        }

        return $identifier;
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


    public function getContacts($id): JsonResponse
    {
        try {
            $company = MasterCompany::find($id);

            if (!$company) {
                return response()->json([
                    'success' => false,
                    'message' => 'Company not found'
                ], 404);
            }

            $data = $this->tenantService->executeOnTenantDatabase($company, function () use ($company) {
                // Temporarily switch default connection to tenant so Media model works
                $default = config('database.default');
                config(['database.default' => 'tenant']);

                try {
                    $contacts = \App\Models\Tenant\Contact::with('media')
                        ->orderBy('created_at', 'desc')
                        ->take(5)
                        ->get();

                    return $contacts->map(function ($contact) use ($company) {
                        $profileUrl = $contact->profile;

                        // Fix for tenant profile picture URL path
                        // Replace the tenant identifier in the path (whatever it currently is) with the correct target company identifier
                        // Example: /storage/wrong-id/profile/ -> /storage/correct-id/profile/
                        if ($profileUrl) {
                            $profileUrl = preg_replace('/\/storage\/[^\/]+/', "/storage/{$company->identifier}", $profileUrl);
                        }

                        return [
                            'id' => $contact->id,
                            'name' => trim($contact->first_name . ' ' . ($contact->last_name ?? '')),
                            'email' => $contact->email,
                            'phone' =>  $contact->phone_no,
                            'created_at' => $contact->created_at,
                            'profile_picture' => $profileUrl
                        ];
                    });
                } finally {
                    config(['database.default' => $default]);
                }
            });

            return response()->json([
                'success' => true,
                'message' => 'Contacts retrieved successfully',
                'data' => $data
            ]);
        } catch (\Exception $e) {
            \Log::error('Failed to fetch company contacts: ' . $e->getMessage(), ['company_id' => $id]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch contacts',
                'error' => $e->getMessage()
            ], 500);
        }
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

            $logoUrl = $this->formatLogoUrl($company->logo);
            $favUrl = $this->formatFaviconUrl($company->favicon);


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
                        'reseller_id' => $company->reseller_id,
                        'timezone_id' => $company->timezone_id,
                        'database_name' => $company->database_name,
                        'gotincite_company_id' => $company->gotincite_company_id,
                        'ninja_support_company_id' => $company->ninja_support_company_id,
                        'logo' => $logoUrl, // Add logo URL here
                        'favicon' => $favUrl,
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
            $company = MasterCompany::findOrFail($id);

            // 🗑️ Delete logo if exists - EXACTLY like reseller
            if ($company->logo && Storage::disk('public')->exists($company->logo)) {
                Storage::disk('public')->delete($company->logo);
            }

            // Simple delete - EXACTLY like reseller
            $company->delete();

            return response()->json([
                'success' => true,
                'message' => 'Company deleted successfully',
                'data' => null
            ]);
        } catch (Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Company deletion failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function getLoginUrl($id): JsonResponse
    {
        try {
            $company = MasterCompany::find($id);

            if (!$company) {
                return response()->json([
                    'success' => false,
                    'message' => 'Company not found'
                ], 404);
            }

            // Find the admin user in the tenant database
            $userId = $this->tenantService->executeOnTenantDatabase($company, function () {
                // Try to find a user with Super Admin role first
                $admin = \App\Models\Tenant\Employee::whereHas('role', function ($q) {
                    $q->where('slug', 'super_admin');
                })->where('is_active', true)->first();

                // If no super admin, get the first active user
                if (!$admin) {
                    $admin = \App\Models\Tenant\Employee::where('is_active', true)->first();
                }

                return $admin ? $admin->id : null;
            });

            if (!$userId) {
                return response()->json([
                    'success' => false,
                    'message' => 'No active user found for this company'
                ], 404);
            }

            // Generate signed URL
            // Point to the master API execution of magic-login
            // The magic-login endpoint will handle the redirection
            $url = \Illuminate\Support\Facades\URL::temporarySignedRoute(
                'magic.login',
                now()->addMinutes(5),
                [
                    'user_id' => $userId,
                    'company_id' => $company->id
                ]
            );

            return response()->json([
                'success' => true,
                'url' => $url
            ]);
        } catch (\Exception $e) {
            \Log::error('Failed to generate login URL: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to generate login URL',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}

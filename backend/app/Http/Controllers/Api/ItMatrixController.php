<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Company;
use App\Models\MasterEmployee;
use App\Models\Reseller;
use App\Models\User;
use App\Models\Tenant\Employee;
use App\Services\TenantService;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\JsonResponse;
use Laravel\Sanctum\PersonalAccessToken;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Tag;
use Carbon\Carbon;
use App\Models\Tenant\LeadSource;
use App\Http\Requests\LoginRequest;
use Illuminate\Support\Str;

class ItMatrixController extends Controller
{
    protected TenantService $tenantService;

    public function __construct(TenantService $tenantService)
    {
        $this->tenantService = $tenantService;
    }

    /**
     * Authenticate user by Company Name, Email, and Password.
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->only(['email', 'password']);
        //$identifier = $request->attributes->get('requestIdentifier');
        // if (!$identifier) {
        //     return response()->json(['success' => false, 'message' => 'Tenant  missing'], 403);
        // }
        // $masterAdminEmail = strtolower(env('MASTER_ADMIN_EMAIL', ''));
        // $masterAdminPassword = env('MASTER_ADMIN_PASSWORD', '');
        // $tokenName = env('MASTER_ADMIN_NAME', 'masteradmin');
        // if ($masterAdminEmail && $masterAdminEmail === $request->email) {
        //     if (($masterAdminPassword == $credentials['password'])) {
        //         $masterAdminLogin = $this->check_masterAdminLogin($credentials);
        //         return $masterAdminLogin;
        //     } else {
        //         return response()->json(['success' => false, 'message' => 'Invalid credentials'], 403);
        //     }
        // }
        // return response()->json(['success' => false, 'message' => 'Testing response'.$request->email], 403);
        $masterEmployee = MasterEmployee::where(function ($q) use ($request) {
            $q->where('username', $request->email)
                ->orWhere('work_email', $request->email);
        })->first();
        // If employee exists but is inactive, return explicit message
        if ($masterEmployee && !$masterEmployee->is_active) {
            return response()->json(['success' => false, 'message' => 'Your account is inactive'], 403);
        }
        // MasterEmployee is used only for retrieving company info and verifying existence.
        // It is NOT used for the main authentication session (Sanctum token is for Tenant/Employee).
        //$companyId = $masterEmployee ? $masterEmployee->company_id : null;
        $companyId = MasterEmployee::where('username', $request->email)
            ->orWhere('work_email', $request->email)
            ->where("is_active", 1)
            ->value('company_id');

        if (!$companyId) {
            return response()->json(['success' => false, 'message' => 'Invalid credentials'], 403);
        }
        // 1. Find company in parent (master) database
        $company = Company::where('id', $companyId)->first();
        if (!$company) {
            return response()->json(['success' => false, 'message' => 'Company not found'], 403);
        }
        $chk_reseller = false;

        if ($company->reseller_id) {
            $is_reseller_chk = Reseller::where('id', $company->reseller_id)->first();
            if ($request->email == $is_reseller_chk->email) {
                $chk_reseller = true;
            }
        }
        // 2. Find user in parent DB by email and company
        $user = User::where('company_id', $company->id)
            ->where(function ($q) use ($request) {
                $q->where('email', $request->email);
            })
            ->first();
        // 3. Switch to tenant database
        $this->tenantService->switchToTenantDatabase($company);

        // 4. Find tenant user by email or username
        // $tenantUser = \App\Models\Tenant\TenantUser::where('email', $request->email)->first();
        $tenantUser = Employee::where(function ($query) use ($request) {
            $query->where('username', $request->email)
                ->orWhere('work_email', $request->email); // 👈 or condition inside same group
        })
            ->where('is_active', 1)
            ->first();

        if (!$tenantUser) {
            $tenantUser = Employee::where('work_email', $request->email)->where("is_active", 1)->first();
        }
        if ($tenantUser && (class_basename($tenantUser) == class_basename(Employee::class))) {
            $tenantUser->name = $tenantUser->first_name . ' ' . $tenantUser->last_name;
            $tenantUser->email = $tenantUser->work_email;
        }
        if (!$tenantUser) {
            // $tenantUser = \App\Models\Tenant\Employee::where('username', $request->email)->first();
            // $tenantUser = \App\Models\Tenant\TenantUser::where('email', $request->email)->first();
            // if ($tenantUser) {
            //     $tenantUser->name = $tenantUser->first_name . ' ' . $tenantUser->last_name;
            //     $tenantUser->email = $tenantUser->work_email;
            // }
        }
        if (!$user && !$tenantUser) {
            return response()->json(['success' => false, 'message' => 'Invalid credentials'], 403);
        }

        // Check for email verification
        if (!$company->email_verified_at && !$chk_reseller && !$company->reseller_id) {
            return response()->json(['success' => false, 'message' => 'Your account is not verified. Please check your email for the verification link.'], 403);
        }

        if (!$user?->is_active && !$tenantUser) {
            return response()->json(['success' => false, 'message' => 'Account is inactive'], 403);
        }
        // 5. Check password
        if (!$tenantUser || !Hash::check($credentials['password'], $tenantUser->password)) {
            return response()->json(['success' => false, 'message' => 'Invalid credentials'], 403);
        }
        // 6. Generate token for tenant user
        $remember = $request->boolean('remember_me');

        return $this->buildAuthResponse($tenantUser, $company, $remember);
    }

    public function check_masterAdminLogin(array $credentials): ?JsonResponse
    {
        // Create simple token (no encryption)
        $token = base64_encode(Str::random(40) . time());

        return response()->json([
            'success' => true,
            'message' => 'Super Admin login successful',
            'data' => [
                'is_master_admin' => true,
                'user' => [
                    'id' => 0,
                    'name' => env('MASTER_ADMIN_NAME', 'Master Admin'),
                    'email' => env('MASTER_ADMIN_EMAIL', ''),
                    'role' => ['name' => 'Master Admin'],
                    'permissions' => [''],
                ],
                'company' => [
                    'id' => time(),
                    'name' => 'admin',
                    'identifier' => 'admin',
                    'company_url' => '',
                    "crm_type" => 'admin',
                    "logo" => '',
                    'reseller_id' => 0,
                ],
                'token' => $token,
            ]
        ]);
    }

    public function getFields(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'company_name' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $companyName = $request->input('company_name');
            $company = Company::where('name', $companyName)->first();

            if (!$company) {
                return response()->json([
                    'success' => false,
                    'message' => 'Company not found'
                ], 404);
            }

            // Switch to Tenant Database
            $this->tenantService->switchToTenantDatabase($company);

            // Fetch ALL allowed contact fields from Mapping
            $dynamicFields = \App\Constants\ContactMapping::getDynamicFields();

            return response()->json([
                'success' => true,
                'data' => $dynamicFields
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch fields',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Import Matrix - validates token and returns user info.
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function importMatrix(Request $request): JsonResponse
    {
        // 1. Validate Input Structure
        $validator = Validator::make($request->all(), [
            'company_name' => 'required|string',
            'leads' => 'required|array',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors() // e.g. "leads field is required"
            ], 422);
        }

        $companyName = $request->input('company_name');
        $items = $request->input('leads');

        if (empty($items)) {
            return response()->json([
                'success' => false,
                'message' => 'No leads provided'
            ], 400);
        }

        try {
            // 2. Find Company (Master DB)
            $company = Company::where('name', $companyName)->first();

            if (!$company) {
                return response()->json([
                    'success' => false,
                    'message' => 'Company not found'
                ], 404);
            }

            // 3. Switch to Tenant Database
            $this->tenantService->switchToTenantDatabase($company);

            // 4. Verify Identity via Sanctum Token
            $user = auth()->guard('sanctum')->user();

            if (!$user) {
                // Fallback: Try manually retrieving token from header
                $token = $request->bearerToken();
                if ($token) {
                    $accessToken = PersonalAccessToken::findToken($token);
                    if ($accessToken) {
                        $user = $accessToken->tokenable;
                    }
                }
            }

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthenticated'
                ], 401);
            }

            // Fetch custom field keys once per batch
            $definedCustomKeys = \App\Models\Tenant\Customfields\CustomFolderField::whereHas('customFolder', function ($q) {
                $q->where('type', \App\Enums\CustomFolderType::CONTACT);
            })->where('deletable', true)->pluck('key')->toArray();

            // Fetch ALL allowed contact fields from Mapping
            $dynamicFields = array_keys(\App\Constants\ContactMapping::getDynamicFields());
            $staticFields = array_keys(\App\Constants\ContactMapping::STATIC_FIELDS);

            // Ensure essential system keys are allowed
            $dynamicFields[] = 'phone_number_country_code';
            $dynamicFields[] = 'owner_id';

            // 5. Process Items
            $processed = [];
            $errors = [];
            $successCount = 0;

            foreach ($items as $index => $item) {
                // Extract only valid fields based on ContactMapping combining static and custom
                $contactData = collect($item)->only($dynamicFields)->toArray();

                $customPayload = [];
                // Group custom fields into JSON payload, keeping static fields natively
                foreach ($contactData as $key => $val) {
                    if (in_array($key, $definedCustomKeys)) {
                        $customPayload[$key] = $val;
                        unset($contactData[$key]); // Remove from root so it doesn't cause unknown column SQL errors
                    }
                }

                if (!empty($customPayload)) {
                    $contactData['custom_fields'] = $customPayload;
                }

                // Validate Item
                $itemValidator = Validator::make($contactData, [
                    'first_name' => 'required|string',
                    'email' => 'required|email',
                ]);

                if ($itemValidator->fails()) {
                    $errors[] = [
                        'index' => $index,
                        'email' => $contactData['email'] ?? null,
                        'errors' => $itemValidator->errors()
                    ];
                    continue;
                }

                try {
                    // PRE-PROCESS Logic (Phone, DOB, Name, Limits)

                    // First Name Validation (Already partly done by itemValidator, but we check regex & len)
                    $firstName = $contactData['first_name'] ?? '';
                    if (strlen($firstName) > 50) {
                        $errors[] = ['index' => $index, 'email' => $contactData['email'] ?? null, 'error' => "First Name must not exceed 50 characters"];
                        continue;
                    } elseif (!empty($firstName) && !preg_match('/^[a-zA-Z\s]+$/', $firstName)) {
                        $errors[] = ['index' => $index, 'email' => $contactData['email'] ?? null, 'error' => "First Name can only contain letters and spaces"];
                        continue;
                    }

                    // Last Name Validation
                    $lastName = $contactData['last_name'] ?? '';
                    if ($lastName) {
                        if (strlen($lastName) > 50 || !preg_match('/^[a-zA-Z\s]+$/', $lastName)) {
                            unset($contactData['last_name']);
                        }
                    }

                    // Gender Validation
                    $gender = $contactData['gender'] ?? null;
                    if ($gender) {
                        $genderLower = strtolower($gender);
                        if (!in_array($genderLower, ['male', 'female', 'other'])) {
                            unset($contactData['gender']);
                        } else {
                            $contactData['gender'] = $genderLower;
                        }
                    }

                    $dateFields = ['dob', 'first_contact_date', 'second_contact_date'];
                    foreach ($dateFields as $df) {
                        if (!empty($contactData[$df])) {
                            try {
                                $contactData[$df] = Carbon::parse($contactData[$df])->format('Y-m-d');
                            } catch (\Exception $e) {
                                unset($contactData[$df]);
                            }
                        }
                    }

                    if (!empty($contactData['phone_number_country_code']) && !empty($contactData['phone_no'])) {
                        $code = preg_replace('/[^0-9]/', '', $contactData['phone_number_country_code']);
                        $number = preg_replace('/[^0-9]/', '', $contactData['phone_no']);
                        $contactData['phone_no'] = $code . $number;
                    } elseif (!empty($contactData['phone_no'])) {
                        $contactData['phone_no'] = preg_replace('/[^0-9]/', '', $contactData['phone_no']);
                    }

                    $lenFields = ['zip_code', 'job_title', 'industry', 'business_name', 'home_budget'];
                    foreach ($lenFields as $lf) {
                        if (!empty($contactData[$lf]) && strlen($contactData[$lf]) > 50) {
                            unset($contactData[$lf]);
                        }
                    }

                    if (!empty($contactData['business_email']) && !filter_var($contactData['business_email'], FILTER_VALIDATE_EMAIL)) {
                        unset($contactData['business_email']);
                    }

                    $socialFields = ['facebook_url', 'instagram_url', 'linkedin_url'];
                    foreach ($socialFields as $sf) {
                        if (!empty($contactData[$sf]) && !filter_var($contactData[$sf], FILTER_VALIDATE_URL)) {
                            unset($contactData[$sf]);
                        }
                    }

                    // Secondary Contact
                    $secData = [];
                    $secFields = [
                        'secondary_first_name' => 'first_name',
                        'secondary_last_name' => 'last_name',
                        'secondary_relationship' => 'relationship',
                        'secondary_mobile_no' => 'mobile_no',
                        'secondary_email' => 'email',
                    ];
                    $hasSecondary = false;
                    foreach ($secFields as $reqKey => $dbKey) {
                        if (array_key_exists($reqKey, $contactData)) {
                            $val = $contactData[$reqKey];
                            if ($val !== '' && $val !== null) {
                                $secData[$dbKey] = $val;
                                $hasSecondary = true;
                            }
                            unset($contactData[$reqKey]);
                        }
                    }

                    if ($hasSecondary) {
                        if (!empty($secData['first_name']) && (strlen($secData['first_name']) > 50 || !preg_match('/^[a-zA-Z\s]+$/', $secData['first_name']))) unset($secData['first_name']);
                        if (!empty($secData['last_name']) && (strlen($secData['last_name']) > 50 || !preg_match('/^[a-zA-Z\s]+$/', $secData['last_name']))) unset($secData['last_name']);
                        if (!empty($secData['email']) && !filter_var($secData['email'], FILTER_VALIDATE_EMAIL)) unset($secData['email']);
                        if (!empty($secData['mobile_no']) && strlen($secData['mobile_no']) > 50) unset($secData['mobile_no']);
                        if (!empty($secData['relationship'])) {
                            $relUpper = strtoupper($secData['relationship']);
                            if (!in_array($relUpper, array_column(\App\Enums\SecondaryContactRealtionshipEnum::cases(), 'value'))) {
                                unset($secData['relationship']);
                            } else {
                                $secData['relationship'] = $relUpper;
                            }
                        }
                    }

                    $fullName = trim(($contactData['first_name'] ?? '') . ' ' . ($contactData['last_name'] ?? ''));

                    // Prepare Common Payload using all non-relationship and valid fields
                    $excludeFields = ['tags', 'source', 'phone_number_country_code'];
                    $payload = [];
                    foreach ($contactData as $field => $value) {
                        if (!in_array($field, $excludeFields)) {
                            $payload[$field] = $value;
                        }
                    }

                    $payload['full_name'] = $fullName;
                    if (array_key_exists('phone_number_country_code', $contactData)) {
                        $payload['country_code'] = $contactData['phone_number_country_code'];
                    }
                    // dd($contactData);

                    if (!empty($contactData['source'])) {
                        $source = LeadSource::where('name', $contactData['source'])->whereNull('deleted_at')->first();
                        if (!$source) {
                            $source = LeadSource::create([
                                'name' => $contactData['source'],
                                'status' => 'active',
                                'record_status' => 1,
                            ]);
                        }
                        $payload['source_id'] = $source->id;
                    }

                    $payload['updated_at'] = now();

                    // Check Duplicate (Email OR Phone) - AFTER normalization
                    $contact = Contact::where(function ($query) use ($contactData) {
                        $query->where('email', $contactData['email']);
                        if (!empty($contactData['phone_no'])) {
                            $query->orWhere('phone_no', $contactData['phone_no']);
                        }
                    })->first();

                    $status = '';
                    if ($contact) {
                        // Update existing
                        $contact->update($payload);

                        if ($hasSecondary && !empty($secData)) {
                            $contact->secondaryContact()->updateOrCreate(['contact_id' => $contact->id], $secData);
                        }

                        try {
                            $emailSequenceService = app(\App\Services\EmailSequenceService::class);
                            $emailSequenceService->triggerWelcomeEmails(
                                'Contact Updated',
                                'Contact',
                                $contact->id
                            );
                        } catch (\Exception $e) {
                            \Illuminate\Support\Facades\Log::error('Contact Updated Email Trigger failed: ' . $e->getMessage());
                        }

                        $status = 'Updated';
                    } else {
                        // Create new
                        // Defaults: owner_id defaults to auth user if not in payload
                        $defaults = [
                            'owner_id' => $user->id,
                            'created_by' => $user->id,
                            'created_at' => now(),
                        ];
                        // Payload overrides defaults (e.g. if owner_id is provided)
                        $createPayload = array_merge($defaults, $payload);

                        $contact = Contact::create($createPayload);

                        if ($hasSecondary && !empty($secData)) {
                            $contact->secondaryContact()->create($secData);
                        }

                        try {
                            $emailSequenceService = app(\App\Services\EmailSequenceService::class);
                            $emailSequenceService->triggerWelcomeEmails(
                                'Contact Created',
                                'Contact',
                                $contact->id
                            );
                        } catch (\Exception $e) {
                            \Illuminate\Support\Facades\Log::error('Contact Created Email Trigger failed: ' . $e->getMessage());
                        }
                        $status = 'Created';
                    }

                    $this->processTags($contactData['tags'] ?? [], $contact);

                    $processed[] = [
                        'index' => $index,
                        'contact_id' => $contact->id,
                        'status' => $status,
                        'message' => "Contact successfully $status"
                    ];
                    $successCount++;
                } catch (\Exception $e) {
                    $errors[] = [
                        'index' => $index,
                        'email' => $contactData['email'] ?? null,
                        'error' => $e->getMessage()
                    ];
                }
            }

            // 6. Return Response
            return response()->json([
                'success' => true,
                'message' => 'Import processed',
                'summary' => [
                    'total_processed' => count($items),
                    'success_count' => $successCount,
                    'error_count' => count($errors),
                ],
                'data' => [
                    'user' => [
                        'id' => $user->id,
                        'name' => $user->first_name . ' ' . $user->last_name,
                        'email' => $user->work_email,
                        'company_name' => $company->name
                    ],
                    'results' => $processed,
                    'errors' => $errors
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Operation failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    /**
     * Process and attach tags to contact.
     *
     * @param mixed $tagsInput String (comma-separated) or Array
     * @param Contact $contact
     */
    private function processTags($tagsInput, Contact $contact)
    {
        if (empty($tagsInput)) return;

        $tagNames = [];
        if (is_array($tagsInput)) {
            $tagNames = $tagsInput;
        } elseif (is_string($tagsInput)) {
            $tagNames = array_filter(array_map('trim', explode(',', $tagsInput)));
        }

        $tagNames = array_unique($tagNames);

        if (!empty($tagNames)) {
            $tagIds = [];
            foreach ($tagNames as $tagName) {
                if (is_string($tagName)) {
                    $tagName = trim($tagName);
                    if (empty($tagName)) continue;
                    if (str_starts_with(strtolower($tagName), 'http')) continue;
                    if (strlen($tagName) > 50) $tagName = mb_substr($tagName, 0, 50);

                    // Find or Create Tag (Case-insensitive check)
                    $tag = Tag::whereRaw('LOWER(name) = ?', [strtolower($tagName)])->first();
                    if (!$tag) {
                        $tag = Tag::create(['name' => $tagName]);
                    }
                    $tagIds[] = $tag->id;
                }
            }

            if (!empty($tagIds) && method_exists($contact, 'tags')) {
                $contact->tags()->syncWithoutDetaching($tagIds);
            }
        }
    }
}

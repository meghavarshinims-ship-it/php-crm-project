<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Company;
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
    public function login(Request $request): JsonResponse
    {
        // 1. Validate Input
        $validator = Validator::make($request->all(), [
            'company_name' => 'required|string',
            'email' => 'required|string', // Could be email or username
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $companyName = $request->input('company_name');
        $email = $request->input('email');
        $password = $request->input('password');

        // 2. Find Company by Name (Master DB)
        $company = Company::where('name', $companyName)->first();

        if (!$company) {
            return response()->json([
                'success' => false,
                'message' => 'Company not found'
            ], 404);
        }

        try {
            // 3. Switch to Tenant Database
            $this->tenantService->switchToTenantDatabase($company);

            // 4. Find User in Tenant Database
            // Check against username or work_email
            $employee = Employee::where(function ($query) use ($email) {
                $query->where('username', $email)
                    ->orWhere('work_email', $email);
            })->first();

            // 5. Verify User and Password
            if (!$employee || !Hash::check($password, $employee->password)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid credentials'
                ], 401);
            }

            if (!$employee->is_active) {
                return response()->json([
                    'success' => false,
                    'message' => 'Account is inactive'
                ], 403);
            }

            // 6. Generate Token
            $token = $employee->createToken('it-matrix-auth-token')->plainTextToken;

            // Load role/permissions if needed (optional, keeping it simple as per request)
            // $employee->load(['role.permissions']); 

            return response()->json([
                'success' => true,
                'message' => 'Login successful',
                'data' => [
                    'token' => $token,
                    'user' => [
                        'id' => $employee->id,
                        'name' => $employee->first_name . ' ' . $employee->last_name,
                        'email' => $employee->work_email,
                        'company_id' => $company->id,
                        'company_name' => $company->name,
                    ]
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Authentication failed',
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

            // 5. Process Items
            $processed = [];
            $errors = [];
            $successCount = 0;

            foreach ($items as $index => $item) {
                // Extract contact fields
                $contactData = collect($item)->only([
                    'first_name',
                    'last_name',
                    'email',
                    'phone_no',
                    'phone_number_country_code',
                    'address',
                    'dob',
                    'owner_id',
                    'tags',
                    'source_name'
                ])->toArray();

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
                    // PRE-PROCESS Logic (Phone, DOB, Name)
                    if (!empty($contactData['dob'])) {
                        try {
                            $contactData['dob'] = Carbon::parse($contactData['dob'])->format('Y-m-d');
                        } catch (\Exception $e) {
                            unset($contactData['dob']);
                        }
                    }

                    if (!empty($contactData['phone_number_country_code']) && !empty($contactData['phone_no'])) {
                        $code = preg_replace('/[^0-9]/', '', $contactData['phone_number_country_code']);
                        $number = preg_replace('/[^0-9]/', '', $contactData['phone_no']);
                        $contactData['phone_no'] = $code . $number;
                    } elseif (!empty($contactData['phone_no'])) {
                        $contactData['phone_no'] = preg_replace('/[^0-9]/', '', $contactData['phone_no']);
                    }

                    $fullName = trim(($contactData['first_name'] ?? '') . ' ' . ($contactData['last_name'] ?? ''));

                    // Prepare Common Payload
                    $payload = [
                        'first_name' => $contactData['first_name'],
                        'last_name' => $contactData['last_name'] ?? null,
                        'full_name' => $fullName,
                        'email' => $contactData['email'],
                        'phone_no' => $contactData['phone_no'] ?? null,
                        'address' => $contactData['address'] ?? null,
                        'country_code' => $contactData['phone_number_country_code'] ?? null,
                        'dob' => $contactData['dob'] ?? null,
                        'updated_at' => now(),
                    ];


                    $validFields = ['first_name', 'last_name', 'email', 'phone_no', 'address', 'dob', 'owner_id'];
                    $payload = [];
                    foreach ($validFields as $field) {
                        if (array_key_exists($field, $contactData)) {
                            $payload[$field] = $contactData[$field];
                        }
                    }
                    $payload['full_name'] = $fullName;
                    if (array_key_exists('phone_number_country_code', $contactData)) {
                        $payload['country_code'] = $contactData['phone_number_country_code'];
                    }

                    if (!empty($contactData['source_name'])) {
                        $source = LeadSource::where('name', $contactData['source_name'])->whereNull('deleted_at')->first();
                        if (!$source) {
                            $source = LeadSource::create([
                                'name' => $contactData['source_name'],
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

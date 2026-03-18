<?php

namespace App\Services;

use App\Models\Tenant\WhatsAppPhoneNumber;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use App\Constants\Pagination;
use libphonenumber\PhoneNumberUtil;
use App\Helpers\DynamicTranslator;

class WhatsAppPhoneNumberService
{
    protected string $accessToken;
    protected string $businessAccountId;
    protected string $baseUrl;

    public function __construct()
    {
        //      $this->accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');
        //      $this->businessAccountId = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');
        //     //$this->accessToken = config('services.meta.token');
        //   // $this->businessAccountId = config('services.meta.business_account_id');
        //     $this->baseUrl = 'https://graph.facebook.com/v23.0';
    }
    protected function init()
    {
        $this->accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token') ?? '';
        Log::info('Access Token', [$this->accessToken]);
        $this->businessAccountId = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');
        // $selectedWaba = WhatsAppWabaAccount::getSelected();
        // $this->businessAccountId = $selectedWaba ? $selectedWaba->waba_id : (Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id') ?? '');
    }
    /**
     * Get phone number ID from display number and verify business association
     */
    public function verifyAndGetPhoneNumberId(string $displayPhoneNumber): array
    {
        $this->init();
        try {
            $url = "{$this->baseUrl}/{$this->businessAccountId}/phone_numbers";

            $response = Http::withToken($this->accessToken)->get($url);

            if (!$response->successful()) {
                return [
                    'success' => false,
                    'message' => 'Failed to retrieve phone numbers from Facebook',
                    'error' => $response->json()
                ];
            }

            $phoneNumbers = $response->json()['data'] ?? [];

            // Find matching phone number
            $matchingNumber = collect($phoneNumbers)->first(function ($number) use ($displayPhoneNumber) {
                return $number['display_phone_number'] === $displayPhoneNumber;
            });

            if ($matchingNumber) {
                return [
                    'success' => true,
                    'verified' => true,
                    'phone_number_id' => $matchingNumber['id'],
                    'facebook_data' => $matchingNumber,
                    'message' => 'Phone number found and verified in business account'
                ];
            }

            return [
                'success' => true,
                'verified' => false,
                'phone_number_id' => null,
                'facebook_data' => null,
                'message' => 'Phone number not found in business account'
            ];
        } catch (\Exception $e) {
            Log::error('Error verifying phone number', [
                'display_phone_number' => $displayPhoneNumber,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Error occurred while verifying phone number',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Create phone number with enhanced data
     */
    public function createPhoneNumber(string $displayPhoneNumber): array
    {
        $this->init();
        Log::info('WhatsApp phone number created successfully');
        try {
            // Get phone numbers from Facebook to find the matching one
            $facebookResult = $this->getPhoneNumbersFromFacebook();

            if (!$facebookResult['success']) {
                return $facebookResult;
            }

            $facebookPhoneNumbers = $facebookResult['data'];
            $matchingPhoneNumber = collect($facebookPhoneNumbers)
                ->firstWhere('display_phone_number', $displayPhoneNumber);

            if (!$matchingPhoneNumber) {
                return [
                    'success' => false,
                    'message' => 'Phone number not found in your Facebook Business Account'
                ];
            }

            // Check if already exists
            $existingPhoneNumber = WhatsAppPhoneNumber::where('phone_number_id', $matchingPhoneNumber['id'])->first();
            if ($existingPhoneNumber) {
                return [
                    'success' => false,
                    'message' => 'Phone number already exists in your account'
                ];
            }

            // Parse country information
            $countryInfo = $this->parsePhoneNumberCountry($displayPhoneNumber);

            // Determine messaging limits based on throughput level
            $messagingLimit = $this->getMessagingLimit($matchingPhoneNumber['throughput'] ?? []);

            // Deactivate other active phone numbers if this is the first one
            $activeCount = WhatsAppPhoneNumber::where('is_active', true)->count();
            $isActive = $activeCount === 0; // Make first phone number active

            //  Clean phone number before saving
            $cleanPhoneNumber = ltrim($displayPhoneNumber, '+');

            $phoneNumber = WhatsAppPhoneNumber::create([
                'phone_number_id' => $matchingPhoneNumber['id'],
                'business_account_id' => $this->businessAccountId,
                'display_phone_number' => $cleanPhoneNumber,
                'country_code' => $countryInfo['country_code'],
                'country_name' => $countryInfo['country_name'],
                'verified_name' => $matchingPhoneNumber['verified_name'],
                'business_name' => $matchingPhoneNumber['verified_name'], // Can be updated later
                'quality_rating' => $matchingPhoneNumber['quality_rating'] ?? 'UNKNOWN',
                'messaging_limit_per_24h' => $messagingLimit,
                'throughput_level' => $matchingPhoneNumber['throughput']['level'] ?? 'STANDARD',
                'platform_type' => $matchingPhoneNumber['platform_type'] ?? 'CLOUD_API',
                'code_verification_status' => $matchingPhoneNumber['code_verification_status'] ?? 'NOT_VERIFIED',
                'is_active' => $isActive,
                'is_business_verified' => in_array(($matchingPhoneNumber['code_verification_status'] ?? 'NOT_VERIFIED'), ['VERIFIED', 'EXPIRED']),
                'facebook_data' => $matchingPhoneNumber,
                'last_verified_at' => now()
            ]);

            Log::info('WhatsApp phone number created successfully', [
                'phone_number_id' => $phoneNumber->phone_number_id,
                'business_account_id' => $phoneNumber->business_account_id,
                'display_phone_number' => $phoneNumber->display_phone_number,
                'country' => $countryInfo['country_name'],
                'messaging_limit' => $messagingLimit
            ]);

            return [
                'success' => true,
                'message' => 'Phone number added successfully',
                'data' => $phoneNumber->fresh()
            ];
        } catch (\Exception $e) {
            Log::error('Error creating WhatsApp phone number', [
                'display_phone_number' => $displayPhoneNumber,
                'business_account_id' => $this->businessAccountId,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Failed to add phone number',
                'error' => $e->getMessage()
            ];
        }
    }
    /**
     * Parse country information from phone number
     */
    private function parsePhoneNumberCountry(string $phoneNumber): array
    {
        $this->init();
        try {
            $phoneUtil = PhoneNumberUtil::getInstance();
            $numberProto = $phoneUtil->parse($phoneNumber, null);

            $countryCode = $phoneUtil->getRegionCodeForNumber($numberProto);
            $countryName = $this->getCountryName($countryCode);

            return [
                'country_code' => $countryCode,
                'country_name' => $countryName
            ];
        } catch (\Exception $e) {
            // Fallback for common country codes
            $fallbackCountries = [
                '1' => ['code' => 'US', 'name' => 'United States'],
                '44' => ['code' => 'GB', 'name' => 'United Kingdom'],
                '91' => ['code' => 'IN', 'name' => 'India'],
                '86' => ['code' => 'CN', 'name' => 'China'],
                '49' => ['code' => 'DE', 'name' => 'Germany'],
                '33' => ['code' => 'FR', 'name' => 'France'],
                '81' => ['code' => 'JP', 'name' => 'Japan'],
                '971' => ['code' => 'AE', 'name' => 'United Arab Emirates'],
            ];

            foreach ($fallbackCountries as $prefix => $country) {
                if (str_starts_with($phoneNumber, $prefix)) {
                    return [
                        'country_code' => $country['code'],
                        'country_name' => $country['name']
                    ];
                }
            }

            return [
                'country_code' => 'UNKNOWN',
                'country_name' => 'Unknown Country'
            ];
        }
    }

    /**
     * Get country name from country code
     */
    private function getCountryName(string $countryCode): string
    {
        $this->init();
        $countries = [
            'US' => 'United States',
            'GB' => 'United Kingdom',
            'CA' => 'Canada',
            'AU' => 'Australia',
            'DE' => 'Germany',
            'FR' => 'France',
            'ES' => 'Spain',
            'IT' => 'Italy',
            'BR' => 'Brazil',
            'MX' => 'Mexico',
            'AR' => 'Argentina',
            'IN' => 'India',
            'JP' => 'Japan',
            'KR' => 'South Korea',
            'CN' => 'China',
            'SG' => 'Singapore',
            'AE' => 'United Arab Emirates',
            'SA' => 'Saudi Arabia',
            'ZA' => 'South Africa',
            'NG' => 'Nigeria',
            'EG' => 'Egypt',
            'KE' => 'Kenya',
            'GH' => 'Ghana',
            'ZM' => 'Zambia',
            'ZW' => 'Zimbabwe',
            'SD' => 'Sudan'
        ];

        return $countries[$countryCode] ?? 'Unknown Country';
    }

    /**
     * Get messaging limit based on throughput level
     */
    private function getMessagingLimit(array $throughput): int
    {
        $this->init();
        $level = $throughput['level'] ?? 'STANDARD';

        return match (strtoupper($level)) {
            'HIGH' => 10000,
            'VERY_HIGH' => 100000,
            'STANDARD' => 1000,
            default => 1000
        };
    }

    /**
     * Update phone number active status
     */
    public function updatePhoneNumberStatus(WhatsAppPhoneNumber $phoneNumber, bool $isActive): array
    {
        $this->init();
        try {
            $oldStatus = $phoneNumber->is_active;

            if ($isActive) {
                // Deactivate all other phone numbers for this business account
                WhatsAppPhoneNumber::where('business_account_id', $phoneNumber->business_account_id)
                    ->where('id', '!=', $phoneNumber->id)
                    ->update(['is_active' => false]);
            }

            $phoneNumber->update(['is_active' => $isActive]);

            Log::info('Phone number status updated', [
                'id' => $phoneNumber->id,
                'display_phone_number' => $phoneNumber->display_phone_number,
                'old_status' => $oldStatus,
                'new_status' => $isActive
            ]);

            $statusText = $isActive ? 'activated' : 'deactivated';

            return [
                'success' => true,
                'message' => "Phone number {$statusText} successfully",
                'data' => $phoneNumber->fresh()
            ];
        } catch (\Exception $e) {
            Log::error('Error updating phone number status', [
                'id' => $phoneNumber->id,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Error occurred while updating phone number status',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Delete phone number
     */
    public function deletePhoneNumber(WhatsAppPhoneNumber $phoneNumber): array
    {
        $this->init();
        try {
            $displayPhoneNumber = $phoneNumber->display_phone_number;
            $phoneNumber->delete();

            Log::info('Phone number deleted', [
                'id' => $phoneNumber->id,
                'display_phone_number' => $displayPhoneNumber
            ]);

            return [
                'success' => true,
                'message' => 'Phone number deleted successfully'
            ];
        } catch (\Exception $e) {
            Log::error('Error deleting phone number', [
                'id' => $phoneNumber->id,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Error occurred while deleting phone number',
                'error' => $e->getMessage()
            ];
        }
    }
    public function getPhoneNumbersFromFacebook(): array
    {
        $this->init();
        try {
            if (!$this->accessToken || !$this->businessAccountId) {
                return [
                    'success' => false,
                    'message' => 'WhatsApp integration not configured',
                    'error' => 'Missing access token or business account ID'
                ];
            }

            $response = Http::withToken($this->accessToken)
                ->get("{$this->baseUrl}/{$this->businessAccountId}/phone_numbers");

            if ($response->successful()) {
                $data = $response->json();
                return [
                    'success' => true,
                    'data' => $data['data'] ?? []
                ];
            }

            return [
                'success' => false,
                'message' => 'Failed to fetch phone numbers from Facebook',
                'error' => $response->json()
            ];
        } catch (\Exception $e) {
            Log::error('Error fetching phone numbers from Facebook', [
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Error occurred while fetching phone numbers',
                'error' => $e->getMessage()
            ];
        }
    }

    public function listPhoneNumbers(Request $request)
    {
        $this->init();
        $language = $request->get('lang', 'en');

        $query = WhatsAppPhoneNumber::where('business_account_id', $this->businessAccountId);

        // Search functionality
        if ($request->filled('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('display_phone_number', 'like', "%{$search}%")
                    ->orWhere('verified_name', 'like', "%{$search}%")
                    ->orWhere('business_name', 'like', "%{$search}%")
                    ->orWhere('country_name', 'like', "%{$search}%")
                    ->orWhere('country_code', 'like', "%{$search}%");
            });
        }


        // Filter by status
        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        // Filter by verification status
        if ($request->filled('is_business_verified')) {
            $query->where('is_business_verified', $request->boolean('is_business_verified'));
        }

        // Filter by quality rating
        if ($request->filled('quality_rating')) {
            $query->where('quality_rating', $request->get('quality_rating'));
        }

        // Filter by country
        if ($request->filled('country_code')) {
            $query->where('country_code', $request->get('country_code'));
        }


        $phones = $query->orderBy('id', 'desc')
            ->paginate($request->get('per_page', Pagination::PER_PAGE));

        // ✅ Translate dynamic fields
        $phones->getCollection()->transform(function ($item) use ($language) {

            $item->country_name = DynamicTranslator::auto_translate(
                $item->country_name,
                $language
            );

            $item->verified_name = DynamicTranslator::auto_translate(
                $item->verified_name,
                $language
            );

            $item->business_name = DynamicTranslator::auto_translate(
                $item->business_name,
                $language
            );

            return $item;
        });

        return $phones;
    }
}

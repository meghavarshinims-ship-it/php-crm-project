<?php

namespace App\Services;

use App\Models\Tenant\WhatsAppPhoneNumber;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use App\Constants\Pagination;
class WhatsAppPhoneNumberService
{
    protected string $accessToken;
    protected string $businessAccountId;
    protected string $baseUrl;

    public function __construct()
    {
         $this->accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');
         $this->businessAccountId = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'business_account_id');
        //$this->accessToken = config('services.meta.token');
       // $this->businessAccountId = config('services.meta.business_account_id');
        $this->baseUrl = 'https://graph.facebook.com/v23.0';
    }

    /**
     * Get phone number ID from display number and verify business association
     */
    public function verifyAndGetPhoneNumberId(string $displayPhoneNumber): array
    {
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
     * Create/Add phone number (only if associated with business profile)
     */
    public function createPhoneNumber(string $displayPhoneNumber): array
    {
        try {
            // Check if phone number already exists
            $existingNumber = WhatsAppPhoneNumber::where('display_phone_number', $displayPhoneNumber)->first();
            
            if ($existingNumber) {
                return [
                    'success' => false,
                    'message' => 'Phone number already exists in system',
                    'data' => $existingNumber
                ];
            }

            // Verify phone number with Facebook
            $verificationResult = $this->verifyAndGetPhoneNumberId($displayPhoneNumber);

            if (!$verificationResult['success']) {
                return [
                    'success' => false,
                    'message' => 'Failed to verify phone number: ' . $verificationResult['message'],
                    'error' => $verificationResult['error'] ?? null
                ];
            }

            // Only proceed if phone number is verified with business account
            if (!$verificationResult['verified']) {
                Log::warning('Attempted to add non-business phone number', [
                    'display_phone_number' => $displayPhoneNumber
                ]);

                return [
                    'success' => false,
                    'message' => 'Phone number is not associated with your WhatsApp Business account. Please add it to your business account first through Facebook Business Manager.',
                    'error' => 'Phone number not found in business account'
                ];
            }

            // Phone number is verified, create in system
            $facebookData = $verificationResult['facebook_data'];
            $phoneNumberData = [
                'phone_number_id' => $verificationResult['phone_number_id'],
                'display_phone_number' => $displayPhoneNumber,
                'verified_name' => $facebookData['verified_name'] ?? null,
                'quality_rating' => $facebookData['quality_rating'] ?? WhatsAppPhoneNumber::QUALITY_UNKNOWN,
                'is_active' => true,
                'is_business_verified' => true,
                'facebook_data' => $facebookData,
                'last_verified_at' => now()
            ];

            $phoneNumber = WhatsAppPhoneNumber::create($phoneNumberData);

            Log::info('WhatsApp phone number created successfully', [
                'id' => $phoneNumber->id,
                'display_phone_number' => $displayPhoneNumber,
                'phone_number_id' => $verificationResult['phone_number_id'],
                'verified_name' => $facebookData['verified_name'] ?? null
            ]);

            return [
                'success' => true,
                'message' => 'Phone number added and verified with business account successfully',
                'data' => $phoneNumber
            ];

        } catch (\Exception $e) {
            Log::error('Error creating phone number', [
                'display_phone_number' => $displayPhoneNumber,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'Error occurred while creating phone number',
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Update phone number active status
     */
    public function updatePhoneNumberStatus(WhatsAppPhoneNumber $phoneNumber, bool $isActive): array
    {
        try {
            $oldStatus = $phoneNumber->is_active;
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
    /**
     * Get all phone numbers from Facebook Business Account
     */
    public function getPhoneNumbersFromFacebook(): array
    {
        try {
            $url = "{$this->baseUrl}/{$this->businessAccountId}/phone_numbers";

            $response = Http::withToken($this->accessToken)->get($url);

            if ($response->successful()) {
                $data = $response->json();
                
                Log::info('Phone numbers retrieved from Facebook successfully', [
                    'count' => count($data['data'] ?? [])
                ]);

                return [
                    'success' => true,
                    'data' => $data['data'] ?? [],
                    'message' => 'Phone numbers retrieved successfully'
                ];
            }

            Log::error('Failed to get phone numbers from Facebook', [
                'response' => $response->json(),
                'status' => $response->status()
            ]);

            return [
                'success' => false,
                'message' => 'Failed to retrieve phone numbers from Facebook',
                'error' => $response->json()
            ];

        } catch (\Exception $e) {
            Log::error('Error getting phone numbers from Facebook', [
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'An error occurred while retrieving phone numbers',
                'error' => $e->getMessage()
            ];
        }
    }
    public function listPhoneNumbers(Request $request)
    {
        return WhatsAppPhoneNumber::orderBy('id', 'desc')->paginate($request->get('per_page', Pagination::PER_PAGE));
    }
}
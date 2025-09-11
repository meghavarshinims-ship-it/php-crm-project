<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\WhatsAppPhoneNumberRequest;
use App\Models\Tenant\WhatsAppPhoneNumber;
use App\Services\WhatsAppPhoneNumberService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class WhatsAppPhoneNumberController extends Controller
{
    protected WhatsAppPhoneNumberService $phoneNumberService;

    public function __construct(WhatsAppPhoneNumberService $phoneNumberService)
    {
        $this->phoneNumberService = $phoneNumberService;
    }
    public function index(Request $request): JsonResponse
    {
        try {
            $phoneNumbers = $this->phoneNumberService->listPhoneNumbers($request);
            return apiResponse(200, 'Phone numbers retrieved successfully', $phoneNumbers);
        } catch (\Exception $e) {
            return apiResponse(500, 'An unexpected error occurred', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Create/Add new phone number
     */
    public function store(WhatsAppPhoneNumberRequest $request): JsonResponse
    {
        try {
            $result = $this->phoneNumberService->createPhoneNumber($request->display_phone_number);

            if ($result['success']) {
                $statusCode = 201;
                return apiResponse($statusCode, $result['message'], $result['data']);
            }

            return apiResponse(400, $result['message'], [
                'error' => $result['error'] ?? null
            ]);

        } catch (\Exception $e) {
            return apiResponse(500, 'An unexpected error occurred', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Update phone number status (activate/deactivate)
     */
    public function updateStatus(WhatsAppPhoneNumberRequest $request, WhatsAppPhoneNumber $phoneNumber): JsonResponse
    {
        try {
            $result = $this->phoneNumberService->updatePhoneNumberStatus(
                $phoneNumber, 
                $request->is_active
            );

            if ($result['success']) {
                return apiResponse(200, $result['message'], $result['data']);
            }

            return apiResponse(400, $result['message'], [
                'error' => $result['error'] ?? null
            ]);

        } catch (\Exception $e) {
            return apiResponse(500, 'An unexpected error occurred', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Delete phone number
     */
    public function destroy(WhatsAppPhoneNumber $phoneNumber): JsonResponse
    {
        try {
            $result = $this->phoneNumberService->deletePhoneNumber($phoneNumber);

            if ($result['success']) {
                return apiResponse(200, $result['message']);
            }

            return apiResponse(400, $result['message'], [
                'error' => $result['error'] ?? null
            ]);

        } catch (\Exception $e) {
            return apiResponse(500, 'An unexpected error occurred', [
                'error' => $e->getMessage()
            ]);
        }
    }
    
    /**
     * Get available phone numbers from Facebook (not yet added)
     */
    
    public function getAvailablePhoneNumbers(): JsonResponse
    {
        try {
            $result = $this->phoneNumberService->getPhoneNumbersFromFacebook();

            if (!$result['success']) {
                return apiResponse(400, $result['message'], [
                    'error' => $result['error'] ?? null
                ]);
            }

            $facebookPhoneNumbers = $result['data'];
            $existingPhoneNumberIds = WhatsAppPhoneNumber::pluck('phone_number_id')->toArray();

            $availablePhoneNumbers = collect($facebookPhoneNumbers)
                ->filter(function ($phoneNumber) use ($existingPhoneNumberIds) {
                    return !in_array($phoneNumber['id'], $existingPhoneNumberIds);
                })
                ->values();

            return apiResponse(200, 'Available phone numbers retrieved successfully', [
                'available_phone_numbers' => $availablePhoneNumbers,
                'count' => $availablePhoneNumbers->count(),
                'total_facebook_numbers' => count($facebookPhoneNumbers)
            ]);

        } catch (\Exception $e) {
            return apiResponse(500, 'Error retrieving available phone numbers', [
                'error' => $e->getMessage()
            ]);
        }
    }
}
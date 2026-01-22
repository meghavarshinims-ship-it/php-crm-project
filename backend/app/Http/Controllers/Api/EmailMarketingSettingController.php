<?php

namespace App\Http\Controllers\Api;

use App\Http\Requests\StoreEmailMarketingSettingRequest;
use App\Http\Requests\UpdateEmailMarketingSettingRequest;
use App\Http\Resources\EmailMarketingSettingCollection;
use App\Http\Resources\EmailMarketingSettingResource;
use App\Models\Tenant\EmailMarketingSetting;
use App\Helpers\EmailMarketingSettingPayloads;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Cache;

class EmailMarketingSettingController extends Controller
{

    public function store(StoreEmailMarketingSettingRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();
            // dd($validated);            
            $setting = EmailMarketingSetting::create($validated);
            
            

            return response()->json([
                'success' => true,
                'message' => 'Email marketing setting created successfully',
                'data' => new EmailMarketingSettingResource($setting)
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create email marketing setting',
                'error' => $e->getMessage()
            ], 500);
        }
    }
  
    public function update (StoreEmailMarketingSettingRequest $request, EmailMarketingSetting $emailMarketingSetting): JsonResponse
    {
        try {
            $validated = $request->validated();
            
            $emailMarketingSetting->update($validated); 

            return response()->json([
                'success' => true,
                'message' => 'Email marketing setting updated successfully',
                'data' => new EmailMarketingSettingResource($emailMarketingSetting)
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update email marketing setting',
                'error' => $e->getMessage()
            ], 500);
        }
    }    
}

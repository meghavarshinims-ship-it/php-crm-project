<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ResellerRegistrationRequest;
use App\Http\Requests\ResellerRequest;
use App\Services\ResellerService;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;
use App\Models\Reseller;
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
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $result = $this->resellerService->registerReseller($request);

        SendResellerCreationWelcomeJob::dispatch($result['company'], $result['employee']);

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
            $result = $this->resellerService->listResellers($request);
            
            return response()->json([
                'success' => true,
                'message' => 'Resellers retrieved successfully',
                'data' => $result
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
        
        // If the result contains a reseller object, use getRawOriginal
        if (isset($result['reseller'])) {
            $result['reseller']['reseller_logo'] = $result['reseller']->getRawOriginal('reseller_logo') ? '/' . $result['reseller']->getRawOriginal('reseller_logo') : null;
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
            $this->resellerService->deleteReseller($id);
            
            return response()->json([
                'success' => true,
                'message' => 'Reseller deleted successfully',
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

    /** ✅ Dropdown/form data */
    public function add()
    {
        try {
            $result = $this->resellerService->getFormData();
            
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
}         
<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ResellerRegistrationRequest;
use App\Http\Requests\ResellerRequest;
use App\Services\ResellerService;
use Illuminate\Support\Facades\Validator;

use Illuminate\Http\Request;
use Exception;

class ResellerController extends Controller
{
    protected ResellerService $resellerService;

    public function __construct(ResellerService $resellerService)
    {
        $this->resellerService = $resellerService;
    }

    /** ✅ Register new reseller with complete setup */
  public function register(Request $request)
{
   
    try {

        $validator = Validator::make($request->all(), [
        'name' => 'required|string|max:100|unique:resellers,name',
        'email' => 'required|email|unique:resellers,email|unique:users,email',
        'phone_number' => 'required|string|max:20|unique:resellers,phone_number',        'password' => 'required|string|min:8|confirmed',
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
                    'reseller_logo' => $result['reseller']->reseller_logo_url,
                ],
               // In both register and store methods, update the company response part:
                'company' => [
                    'id' => $result['company']->id,
                    'name' => $result['company']->name,
                    'email' => $result['company']->email,
                    'phone' => $result['company']->phone,
                    'identifier' => $result['company']->identifier,
                    'slug' => $result['company']->slug,
                    'database_name' => $result['company']->database_name, // Add database_name to response
                    'reseller_id' => $result['company']->reseller_id,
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


/** ✅ Store new reseller (admin creation) */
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
                    'reseller_logo' => $result['reseller']->reseller_logo_url,
                ],
                // In both register and store methods, update the company response part:
            'company' => [
                'id' => $result['company']->id,
                'name' => $result['company']->name,
                'email' => $result['company']->email,
-                'phone_number' => $result['company']->phone_number,
                'identifier' => $result['company']->identifier,
                'slug' => $result['company']->slug,
                'database_name' => $result['company']->database_name, // Add database_name to response
                'reseller_id' => $result['company']->reseller_id,
                'is_reseller' => $result['company']->is_reseller, // Add this line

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
}           'error' => $e->getMessage()
            ], 404);
        }
    }
}
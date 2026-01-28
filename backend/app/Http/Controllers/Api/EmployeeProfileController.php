<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use App\Services\MasterEmployeeSyncService;
use Illuminate\Support\Facades\Log;
use App\Http\Requests\EmployeeProfileRequest;
use App\Models\Tenant\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class EmployeeProfileController extends Controller
{
    protected MasterEmployeeSyncService $masterSyncService;

    public function __construct(
        MasterEmployeeSyncService $masterSyncService
    ) {
        $this->masterSyncService = $masterSyncService;
    }

    public function updateEmployeeProfile(EmployeeProfileRequest $request)
    {
        $tenantIdentifier = getCurrentTenant();

        if ($request->employee_id) {
            $employee = Employee::find($request->employee_id);
        } else {
            $employee = $request->user();
        }

        $data = $request->validated();
        if (isset($data['personal_email'])) {
            $data['work_email'] = $data['personal_email'];
            unset($data['personal_email']);
        }
                if ($request->remove_profile_picture && $employee->profile_picture) {
            Storage::disk('public')->delete($employee->profile_picture);
            $data['profile_picture'] = null;
        }

        // Handle profile picture upload
        if ($request->profile_picture && $request->profile_picture instanceof UploadedFile) {
            // Optionally delete old one before replacing
            if ($employee->profile_picture) {
                Storage::disk('public')->delete($employee->profile_picture);
            }

            $data['profile_picture'] = $request->profile_picture->store("{$tenantIdentifier}/employee_profiles", 'public');
        }

        if ($request->has("remove_signature") && $request->remove_signature) {
            $employee->clearMediaCollection("signature");
        } elseif ($request->has("remove_signature") && !$request->remove_signature) {
            $employee->clearMediaCollection("signature");

            $employee->addMediaFromRequest('signature')
                ->toMediaCollection("signature");
        }

        $data = array_merge($data, $request->getProfilePayload());

        $employee->update($data);

        // Sync to master database
        try {
            $this->masterSyncService->syncEmployeeToMaster($employee, 'update');
        } catch (\Exception $e) {
            Log::error('Failed to sync employee to master database on update', [
                'employee_id' => $employee->id,
                'error' => $e->getMessage()
            ]);
            // Don't fail the request, just log the error
        }

        $checkEmployee = (class_basename($employee) == class_basename(Employee::class));

        if ($checkEmployee) {
            $employee->load(["calendar","language", "timezone"]);
        }

        return apiResponse(200, "Profile updated successfully", $employee);
    }

    public function getEmployeeProfile(Request $request)
    {
        if ($request->employee_id) {
            $employee = Employee::find($request->employee_id);
        } else {
            $employee = $request->user();
        }

        $checkEmployee = (class_basename($employee) == class_basename(Employee::class));

        if ($checkEmployee) {
            $employee->load(["calendar","language", "timezone"]);
        }

        return apiResponse(200, "Profile retrived successfully", $employee);
    }

    public function getEmployeeProfilePicture(Request $request)
    {
        $user = $request->user();

        if ($request->employee_id) {
            $user = Employee::find($request->employee_id);
        }

        $data = [
            "profile_picture" => $user->profile_picture
        ];

        return apiResponse(200, "Profile picture retrived successfully", $data);
    }

    public function removeProfilePicture(Request $request)
{
    $tenantIdentifier = getCurrentTenant();

    // Get employee (self or selected employee)
    $employee = $request->employee_id 
        ? Employee::find($request->employee_id)
        : $request->user();

    if (!$employee) {
        return apiResponse(404, "Employee not found");
    }

    if ($employee->profile_picture) {
        // Delete from storage
        Storage::disk('public')->delete($employee->profile_picture);

        // Update record
        $employee->update([
            'profile_picture' => null
        ]);
    }

    return apiResponse(200, "Profile picture removed successfully", [
        "profile_picture" => null
    ]);
}

}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use App\Http\Requests\EmployeeProfileRequest;
use App\Models\Tenant\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class EmployeeProfileController extends Controller
{
    public function updateEmployeeProfile(EmployeeProfileRequest $request)
    {
        $tenantIdentifier = getCurrentTenant();

        if ($request->employee_id) {
            $employee = Employee::find($request->employee_id);
        } else {
            $employee = $request->user();
        }

        $data = $request->validated();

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
}

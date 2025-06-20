<?php

namespace App\Services;

use App\Models\Tenant\Employee;
use Illuminate\Support\Facades\Hash;
use Illuminate\Http\UploadedFile;

class EmployeeService
{
    public function createEmployee(array $data): Employee
    {
        // Handle profile picture upload
        if (isset($data['profile_picture']) && $data['profile_picture'] instanceof UploadedFile) {
            $data['profile_picture'] = $data['profile_picture']->store('employee_profiles', 'public');
        }

        // Hash password
        $data['password'] = Hash::make($data['password']);

        // Generate unique employee_id (e.g., EMP0001)
        $lastEmployee = Employee::orderBy('id', 'desc')->first();
        $nextId = $lastEmployee ? $lastEmployee->id + 1 : 1;
        $data['employee_id'] = 'EMP' . str_pad($nextId, 4, '0', STR_PAD_LEFT);

        // Store employee_roles as JSON
        if (isset($data['employee_roles'])) {
            $data['employee_roles'] = json_encode($data['employee_roles']);
        }

        return Employee::create($data);
    }
}

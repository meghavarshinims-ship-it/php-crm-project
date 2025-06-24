<?php

namespace App\Services;

use App\Jobs\SendEmployeeRegistrationJob;
use App\Models\Tenant\Employee;
use App\Models\User;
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
        $originalPassword = $data['password'];
        $data['password'] = Hash::make($data['password']);

        // Generate unique employee_id (e.g., EMP0001)
        $lastEmployee = Employee::orderBy('id', 'desc')->first();
        $nextId = $lastEmployee ? $lastEmployee->id + 1 : 1;
        $data['employee_id'] = 'EMP' . str_pad($nextId, 4, '0', STR_PAD_LEFT);

        // Store employee_roles as JSON
        if (isset($data['employee_roles'])) {
            $data['employee_roles'] = json_encode($data['employee_roles']);
        }
        $data['role'] = 'employee';
        $data['permission'] = json_encode(['*']);// Default role for new employees

        $employee = Employee::create($data);

        //Send welcome email
        $user = User::where('email', auth()->user()->email)->first();
        $company = $user->company;

        $companyObj = new \stdClass();
        $companyObj->id = $company->id;
        $companyObj->name = $company->name;
        $companyObj->subdomainUrl = $company->subdomainUrl;

        $employeeObj = new \stdClass();
        $employeeObj->id = $employee->id;
        $employeeObj->name = $employee->first_name . ' ' . $employee->last_name;
        $employeeObj->username = $employee->username;
        $employeeObj->email = $employee->work_email;

        SendEmployeeRegistrationJob::dispatch($companyObj, $employeeObj,$originalPassword);

        return $employee;
    }
    public function listEmployees($request)
    {
        $employees = Employee::select([
                'id',
                'employee_id',
                'first_name',
                'last_name',
                'job_title',
                'city'
            ])
            ->orderBy('id', 'asc')
            ->paginate(1);

        $employees->getCollection()->transform(function ($employee, $index) use ($employees) {
            return [
                'serial_no'    => str_pad((($employees->currentPage() - 1) * $employees->perPage()) + $index + 1, 2, '0', STR_PAD_LEFT),
                'employee_id'  => $employee->employee_id,
                'name'         => $employee->first_name . ' ' . $employee->last_name,
                'job_title'    => $employee->job_title,
                'city'         => $employee->city,
            ];
        });

        return $employees;
    }
}

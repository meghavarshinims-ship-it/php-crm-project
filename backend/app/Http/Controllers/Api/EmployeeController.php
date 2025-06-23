<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Employee\StoreEmployeeRequest;
use App\Services\EmployeeService;


class EmployeeController extends Controller
{
    protected EmployeeService $employeeService;

    public function __construct(EmployeeService $employeeService)
    {
        $this->employeeService = $employeeService;
    }

    /**
     * Store a newly created employee in storage.
     */
    public function store(StoreEmployeeRequest $request)
    {

        $employee = $this->employeeService->createEmployee($request->validated());

        return response()->json([
            'message' => 'Employee created successfully',
            'employee' => $employee
        ], 201);
    }
}

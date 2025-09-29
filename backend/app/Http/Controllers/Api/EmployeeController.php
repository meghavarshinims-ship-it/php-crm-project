<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EmployeeRequest;
use App\Services\EmployeeService;
use Illuminate\Http\Request;
use App\Helpers\ApiResponse;
use App\Constants\ApiResponseMessage;

class EmployeeController extends Controller
{
    protected EmployeeService $employeeService;

    public function __construct(EmployeeService $employeeService)
    {
        $this->employeeService = $employeeService;
    }

    public function index(Request $request)
    {
        return ApiResponse::send(function () use ($request) {
            return $this->employeeService->listEmployees($request);
        });
    }

    public function listSalesAgents(Request $request)
    {
        return ApiResponse::send(function () use ($request) {
            return $this->employeeService->listSalesAgents($request);
        });
    }

    public function listSupervisors(Request $request)
    {
        return ApiResponse::send(function () use ($request) {
            return $this->employeeService->listSupervisors($request);
        });
    }

    public function store(EmployeeRequest $request)
    {
        return ApiResponse::send(function () use ($request) {
            $employee = $this->employeeService->createEmployee($request);
            return $employee;
        }, ApiResponseMessage::EMPLOYEE_CREATED, 201);
    }

    public function show(Request $request, $id)
    {
        return ApiResponse::send(function () use ($id) {
            return $this->employeeService->show($id);
        });
    }

    public function update(EmployeeRequest $request, $id)
    {
        return ApiResponse::send(function () use ($request, $id) {
            $employee = $this->employeeService->updateEmployee($request, $id);
            return $employee;
        }, ApiResponseMessage::EMPLOYEE_UPDATED);
    }

    public function destroy($id)
    {
        return ApiResponse::send(function () use ($id) {
            $this->employeeService->deleteEmployee($id);
            return null;
        }, ApiResponseMessage::EMPLOYEE_DELETED);
    }
    public function terminate($id)
    {
        return ApiResponse::send(function () use ($id) {
            $employee = $this->employeeService->terminateEmployee($id);
            $message = $employee->is_active
                ? ApiResponseMessage::EMPLOYEE_REACTIVATED
                : ApiResponseMessage::EMPLOYEE_TERMINATED;
            return [
                'message' => $message,
                'employee' => $employee
            ];
        });
    }
}

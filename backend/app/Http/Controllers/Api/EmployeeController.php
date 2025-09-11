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
            $this->employeeService->terminateEmployee($id);
            return null;
        }, ApiResponseMessage::EMPLOYEE_TERMINATED);
    }

    public function search(Request $request)
    {
        $employees = $this->employeeService->searchEmployees($request);

        if ($employees->isEmpty()) {
            return ApiResponse::send(function () use ($employees) {
                return [];
            }, ApiResponseMessage::SEARCH_NOT_FOUND);
        }

        return ApiResponse::send(function () use ($employees) {
            return  $employees;
        }, ApiResponseMessage::SEARCH_SUCCESS);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EmployeeRequest;
use App\Services\EmployeeService;
use App\Services\MasterEmployeeSyncService;
use Illuminate\Http\Request;
use App\Helpers\ApiResponse;
use App\Constants\ApiResponseMessage;
use Illuminate\Support\Facades\Log;

class EmployeeController extends Controller
{
    protected EmployeeService $employeeService;
    protected MasterEmployeeSyncService $masterSyncService;

    public function __construct(
        EmployeeService $employeeService,
        MasterEmployeeSyncService $masterSyncService
    ) {
        $this->employeeService = $employeeService;
        $this->masterSyncService = $masterSyncService;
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
            // Create employee in tenant database
            $employee = $this->employeeService->createEmployee($request);
            
            // Sync to master database
            try {
                $this->masterSyncService->syncEmployeeToMaster($employee, 'create');
            } catch (\Exception $e) {
                Log::error('Failed to sync employee to master database on create', [
                    'employee_id' => $employee->id,
                    'error' => $e->getMessage()
                ]);
                // Don't fail the request, just log the error
            }
            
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
            // Update employee in tenant database
            $employee = $this->employeeService->updateEmployee($request, $id);
            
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
            
            return $employee;
        }, ApiResponseMessage::EMPLOYEE_UPDATED);
    }

    public function destroy($id)
    {
        return ApiResponse::send(function () use ($id) {
            // Get employee before deletion for master sync
            $employee = $this->employeeService->show($id);
            
            // Delete from tenant database
            $this->employeeService->deleteEmployee($id);
            
            // Sync deletion to master database
            try {
                $this->masterSyncService->syncEmployeeToMaster($employee, 'delete');
                
            } catch (\Exception $e) {
                Log::error('Failed to sync employee deletion to master database', [
                    'employee_id' => $employee->id,
                    'error' => $e->getMessage()
                ]);
                // Don't fail the request, just log the error
            }
            
            return null;
        }, ApiResponseMessage::EMPLOYEE_DELETED);
    }

    public function terminate($id)
    {
        return ApiResponse::send(function () use ($id) {
            // Terminate/reactivate employee in tenant database
            $employee = $this->employeeService->terminateEmployee($id);
            
            // Sync to master database
            try {
                $this->masterSyncService->syncEmployeeToMaster($employee, 'update');
                
            } catch (\Exception $e) {
                Log::error('Failed to sync employee termination/reactivation to master database', [
                    'employee_id' => $employee->id,
                    'error' => $e->getMessage()
                ]);
                // Don't fail the request, just log the error
            }
            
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
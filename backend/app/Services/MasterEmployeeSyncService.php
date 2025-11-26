<?php

namespace App\Services;

use App\Models\Tenant\Employee;
use App\Models\Company;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Exception;

class MasterEmployeeSyncService
{
    /**
     * Sync employee to master database
     */
    public function syncEmployeeToMaster(Employee $employee, string $operation = 'create'): void
    {
        try {
            // Get current company from tenant context
            $company = $this->getCurrentCompany();
            
            if (!$company) {
                throw new Exception('Company not found for master sync');
            }

            switch ($operation) {
                case 'create':
                    $this->createEmployeeInMaster($employee, $company);
                    break;
                case 'update':
                    $this->updateEmployeeInMaster($employee, $company);
                    break;
                case 'delete':
                    $this->deleteEmployeeInMaster($employee, $company);
                    break;
                default:
                    throw new Exception("Unknown operation: {$operation}");
            }

        } catch (Exception $e) {
            Log::error('Master employee sync failed', [
                'operation' => $operation,
                'employee_id' => $employee->id ?? null,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            throw $e;
        }
    }

    /**
     * Create employee in master database
     */
    protected function createEmployeeInMaster(Employee $employee, Company $company): void
    {
        // Check if employee already exists in master
        $existingEmployee = DB::connection('mysql')
            ->table('employees')
            ->where('company_id', $company->id)
            ->where('tenant_employee_id', $employee->id)
            ->first();

        if ($existingEmployee) {
            // If exists, update instead of create
            $this->updateEmployeeInMaster($employee, $company);
            return;
        }

        // Prepare employee data for master database
        $employeeData = $this->prepareEmployeeDataForMaster($employee, $company);

        // Insert into master database
        DB::connection('mysql')->table('employees')->insert($employeeData);

        Log::info('Employee created in master database', [
            'company_id' => $company->id,
            'tenant_employee_id' => $employee->id,
            'personal_email' => $employee->personal_email
        ]);
    }

    /**
     * Update employee in master database
     */
    protected function updateEmployeeInMaster(Employee $employee, Company $company): void
    {
        // Find existing employee in master
        $existingEmployee = DB::connection('mysql')
            ->table('employees')
            ->where('company_id', $company->id)
            ->where('tenant_employee_id', $employee->id)
            ->first();

        if (!$existingEmployee) {
            // If doesn't exist, create instead of update
            $this->createEmployeeInMaster($employee, $company);
            return;
        }

        // Prepare employee data for master database
        $employeeData = $this->prepareEmployeeDataForMaster($employee, $company, false);

        // Update in master database
        DB::connection('mysql')
            ->table('employees')
            ->where('id', $existingEmployee->id)
            ->update($employeeData);

        Log::info('Employee updated in master database', [
            'master_employee_id' => $existingEmployee->id,
            'company_id' => $company->id,
            'tenant_employee_id' => $employee->id,
            'personal_email' => $employee->personal_email
        ]);

        // Update company and reseller email based on employee's personal_email
        $this->updateCompanyAndResellerEmail($employee, $company);
    }

    /**
     * Update company and reseller email based on employee personal_email
     */
protected function updateCompanyAndResellerEmail(Employee $employee, Company $company): void
{
    try {
        $masterEmployee = DB::connection('mysql')
            ->table('employees')
            ->where('company_id', $company->id)
            ->where('tenant_employee_id', $employee->id)
            ->first();

        if (!$masterEmployee) {
            Log::warning('Employee not found in master database for company/reseller email update', [
                'company_id' => $company->id,
                'tenant_employee_id' => $employee->id
            ]);
            return;
        }

        // Update company email and phone using the company_id from employee record
        if ($masterEmployee->company_id) {
            $companyUpdateData = [
                'email' => $employee->personal_email, // Use personal_email instead of work_email
                'updated_at' => now()
            ];

            // Update company phone/mobile if employee mobile_no is available
            if (!empty($employee->mobile_no)) {
                $companyUpdateData['phone'] = $employee->mobile_no;
            }

            DB::connection('mysql')
                ->table('companies')
                ->where('id', $masterEmployee->company_id)
                ->update($companyUpdateData);
            
            Log::info('Company email and phone updated from employee data', [
                'company_id' => $masterEmployee->company_id,
                'new_email' => $employee->personal_email,
                'new_phone' => $employee->mobile_no ?? 'not updated'
            ]);
        }

        // Update reseller email and phone if employee has reseller_id
        if ($masterEmployee->reseller_id) {
            $resellerUpdateData = [
                'email' => $employee->personal_email, // Use personal_email instead of work_email
                'updated_at' => now()
            ];

            // Update reseller phone_number if employee mobile_no is available
            if (!empty($employee->mobile_no)) {
                $resellerUpdateData['phone_number'] = $employee->mobile_no;
            }

            DB::connection('mysql')
                ->table('resellers')
                ->where('id', $masterEmployee->reseller_id)
                ->update($resellerUpdateData);
            
            Log::info('Reseller email and phone updated from employee personal_email', [
                'reseller_id' => $masterEmployee->reseller_id,
                'new_email' => $employee->personal_email,
                'new_phone_number' => $employee->mobile_no ?? 'not updated'
            ]);
        }

    } catch (Exception $e) {
        Log::error('Failed to update company/reseller email from employee personal_email', [
            'employee_id' => $employee->id,
            'company_id' => $company->id,
            'error' => $e->getMessage()
        ]);
    }
}

    /**
     * Delete employee in master database (soft delete)
     */
    protected function deleteEmployeeInMaster(Employee $employee, Company $company): void
    {
        // Find existing employee in master
        $existingEmployee = DB::connection('mysql')
            ->table('employees')
            ->where('company_id', $company->id)
            ->where('tenant_employee_id', $employee->id)
            ->first();

        if (!$existingEmployee) {
            Log::warning('Employee not found in master database for deletion', [
                'company_id' => $company->id,
                'tenant_employee_id' => $employee->id
            ]);
            return;
        }

        // Soft delete in master database
        DB::connection('mysql')
            ->table('employees')
            ->where('id', $existingEmployee->id)
            ->update([
                'deleted_at' => now(),
                'record_status' => 0,
                'updated_at' => now(),
                'deleted_by' => auth()->id(),
                'deleted_ip' => request()->ip(),
            ]);

        Log::info('Employee soft deleted in master database', [
            'master_employee_id' => $existingEmployee->id,
            'company_id' => $company->id,
            'tenant_employee_id' => $employee->id
        ]);
    }

    /**
     * Prepare employee data for master database
     */
    protected function prepareEmployeeDataForMaster(Employee $employee, Company $company, bool $isCreate = true): array
    {
        $data = [
            'company_id' => $company->id,
            'tenant_employee_id' => $employee->id,
            'username' => $employee->username,
            "password_setup_token" => $employee->password_setup_token,
            'password' => $employee->password,
            'first_name' => $employee->first_name,
            'last_name' => $employee->last_name,
            'work_email' => $employee->work_email,
            'personal_email' => $employee->personal_email, // This is the field we want to update
            'mobile_no' => $employee->mobile_no,
            'work_phone_no' => $employee->work_phone_no,
            'country_id' => $this->validateForeignKeyId('countries', $employee->country_id),
            'state_id' => $this->validateForeignKeyId('states', $employee->state_id),
            'city_id' => $this->validateForeignKeyId('cities', $employee->city_id),
            'address' => $employee->address,
            'employee_id' => $employee->employee_id,
            'profile_picture' => $employee->profile_picture,
            'date_of_birth' => $employee->date_of_birth,
            'job_title' => $employee->job_title,
            'role_id' => $this->mapTenantRoleToMaster($employee->role_id),
            'salary_type' => $employee->salary_type,
            'current_pay' => $employee->current_pay,
            'salary_effective_date' => $employee->salary_effective_date,
            'emergency_first_name' => $employee->emergency_first_name,
            'emergency_last_name' => $employee->emergency_last_name,
            'emergency_relationship' => $employee->emergency_relationship,
            'emergency_email' => $employee->emergency_email,
            'emergency_mobile_no' => $employee->emergency_mobile_no,
            'is_active' => $employee->is_active ?? true,
            'updated_at' => now(),
            'deleted_at' => $employee->deleted_at,
            'record_status' => $employee->record_status ?? 1,
            'updated_by' => auth()->id(),
            'updated_ip' => request()->ip(),
        ];

        if ($isCreate) {
            $data['created_at'] = $employee->created_at ?? now();
            $data['created_by'] = $employee->created_by ?? auth()->id();
            $data['created_ip'] = $employee->created_ip ?? request()->ip();
        }

        return $data;
    }

    /**
     * Get current company from tenant context
     */
    protected function getCurrentCompany(): ?Company
    {
        // Get company from current tenant database name
        $currentDatabase = DB::connection('tenant')->getDatabaseName();
        
        return Company::where('database_name', $currentDatabase)->first();
    }

    /**
     * Map tenant role ID to master role ID
     */
    protected function mapTenantRoleToMaster($tenantRoleId): ?int
    {
        if (empty($tenantRoleId)) {
            return null;
        }

        try {
            // Get tenant role details
            $tenantRole = DB::connection('tenant')->table('roles')->where('id', $tenantRoleId)->first();
            
            if (!$tenantRole) {
                return null;
            }

            // Check if similar role exists in master by slug or name
            $masterRole = DB::connection('mysql')
                ->table('roles')
                ->where(function($query) use ($tenantRole) {
                    $query->where('slug', $tenantRole->slug)
                          ->orWhere('name', $tenantRole->name);
                })
                ->first();

            return $masterRole ? $masterRole->id : null;

        } catch (Exception $e) {
            Log::error('Error mapping tenant role to master role', [
                'tenant_role_id' => $tenantRoleId,
                'error' => $e->getMessage()
            ]);
            
            return null;
        }
    }

    /**
     * Validate foreign key ID exists in master database
     */
    protected function validateForeignKeyId(string $tableName, $foreignId): ?int
    {
        if (empty($foreignId)) {
            return null;
        }

        try {
            // Check if the table exists in master database
            if (!DB::connection('mysql')->getSchemaBuilder()->hasTable($tableName)) {
                return null;
            }

            // Check if the ID exists in master database
            $exists = DB::connection('mysql')
                ->table($tableName)
                ->where('id', $foreignId)
                ->exists();

            return $exists ? $foreignId : null;
        } catch (Exception $e) {
            return null;
        }
    }

    /**
     * Bulk sync employees for a company
     */
    public function bulkSyncEmployeesToMaster(Company $company): array
    {
        $result = ['success' => 0, 'errors' => 0, 'skipped' => 0];
        
        try {
            // Switch to tenant database temporarily
            $originalConnection = DB::getDefaultConnection();
            config(['database.connections.tenant.database' => $company->database_name]);
            DB::purge('tenant');
            DB::reconnect('tenant');

            $employees = Employee::where('record_status', 1)->get();

            foreach ($employees as $employee) {
                try {
                    $this->syncEmployeeToMaster($employee, 'create');
                    $result['success']++;
                } catch (Exception $e) {
                    $result['errors']++;
                    Log::error('Bulk sync employee error', [
                        'employee_id' => $employee->id,
                        'error' => $e->getMessage()
                    ]);
                }
            }

        } catch (Exception $e) {
            throw $e;
        } finally {
            // Reset connection
            DB::setDefaultConnection($originalConnection);
        }

        return $result;
    }
    
}
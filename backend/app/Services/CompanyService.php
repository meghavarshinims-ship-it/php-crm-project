<?php

namespace App\Services;

use App\Models\Company;
use App\Models\Tenant\Company as TenantCompany;
use Illuminate\Support\Facades\DB;
use Exception;

class CompanyService
{
    /**
     * Create a new company record in the master database
     */
    public function createCompany(array $companyData): Company
    {
        try {
            return DB::transaction(function () use ($companyData) {
                // Create company in master database
                $company = Company::create([
                    'name' => $companyData['name'],
                    'email' => $companyData['email'],
                    'phone' => $companyData['phone'],
                    'address' => $companyData['address'] ?? null,
                    'identifier' => $companyData['identifier'],
                    'country_code' => $companyData['country_code'] ?? null,
                    'crm_type' => $companyData['crm_type'] ?? 'default',
                    'timezone_id' => $companyData['timezone_id'] ?? null,
                    'status' => $companyData['status'] ?? 'active',
                    'contact_person' => $companyData['contact_person'] ?? $companyData['name'],
                ]);

                return $company;
            });
        } catch (Exception $e) {
            throw new Exception("Failed to create company: " . $e->getMessage());
        }
    }

    /**
     * Create tenant-specific company data
     */
    public function createTenantCompany(array $companyData, string $tenantId): TenantCompany
    {
        try {
            return TenantCompany::create([
                'name' => $companyData['name'],
                'email' => $companyData['email'],
                'phone' => $companyData['phone'],
                'address' => $companyData['address'] ?? null,
                'identifier' => $companyData['identifier'],
                'country_code' => $companyData['country_code'] ?? null,
                'crm_type' => $companyData['crm_type'] ?? 'default',
                'timezone_id' => $companyData['timezone_id'] ?? null,
                'contact_person' => $companyData['contact_person'] ?? $companyData['name'],
            ]);
        } catch (Exception $e) {
            throw new Exception("Failed to create tenant company: " . $e->getMessage());
        }
    }
}
<?php

namespace App\Services;

use App\Models\Tenant\Company;
use Illuminate\Http\Request;

class CompanyService
{
    /**
     * List all companies with optional search and pagination.
     */
    public function listCompanies(Request $request)
    {
        $query = Company::query();

        // Optional search by company name, email, or contact_person
        if ($search = $request->get('q')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                  ->orWhere('email', 'LIKE', "%{$search}%")
                  ->orWhere('contact_person', 'LIKE', "%{$search}%")
                  ->orWhere('reseller_name', 'LIKE', "%{$search}%");
            });
        }

        // Optional filtering by package
        if ($package = $request->get('package')) {
            $query->where('package', $package);
        }

        return $query->orderBy('id', 'desc')
            ->paginate($request->get('per_page', 15));
    }
}

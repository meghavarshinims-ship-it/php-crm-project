<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\CompanySubDomainLog;

class CompanySubDomainLogController extends Controller
{
    public function getBySubDomain($subdomain)
    {
           $company = CompanySubDomainLog::where('sub_domain', $subdomain)->first();

    if (!$company) {
        return response()->json([
            'success' => false,
            'message' => 'Company not found',
        ], 404);
    }

    return response()->json([
        'success' => true,
        'data' => $company,
    ], 200);

    
    }
}

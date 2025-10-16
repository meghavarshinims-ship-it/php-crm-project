<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Company;
use Illuminate\Http\Request;

class NinjaSupportController extends Controller
{
    /**
     * Handle the incoming request. 
     */
    public function __invoke(Request $request)
    {
        $company = Company::first();

        if (!$company) {
            return response()->json([
                'success' => false,
                'message' => 'Company not found'
            ], 404);
        }

        // Build dynamic URL
        $url = "https://ninjasupport.net/login/single_signin?"
             . "&access_key={$company->ninja_support_apikey}"
             . "&email={$company->ninja_support_email}"
             . "&user_name={$company->ninja_support_name}";

        return response()->json([
            'success' => true,
            'url' => $url
        ]);
    }
}

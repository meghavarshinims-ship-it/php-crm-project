<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Company;
use App\Models\Tenant\Employee;
use Illuminate\Http\Request;

class GotinciteController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(Request $request)
    {
        $company = Company::first();
        $employee = Employee::first();

        if (!$company || !$employee) {
            return response()->json([
                'success' => false,
                'message' => 'Company or Employee not found'
            ], 404);
        }

        $email = $company->gotincite_email ?? $employee->work_email;
        $username = $company->gotincite_username ?? $employee->username;

        // Build dynamic URL
        $url = "https://gotincite.com/demo_survey/admin/index.php?method=single_signin"
             . "&access_key={$company->gotincite_apikey}"
             . "&email={$email}"
             . "&user_name={$username}";

        return response()->json([
            'success' => true,
            'url' => $url
        ]);
    }
}

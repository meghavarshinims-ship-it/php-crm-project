<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MasterEmployee;
use App\Models\Company;
use App\Models\Tenant\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class EmployeePasswordController extends Controller
{
    /**
     * Handle employee password setup using token (one endpoint).
     */
    public function reset(Request $request)
    {
        $request->validate([
            'work_email' => 'required|email',
            'token' => 'required|string',
            'password' => [
                'required',
                'string',
                'min:8',
                'confirmed',
                function ($attribute, $value, $fail) {
                    if (!preg_match('/[A-Z]/', $value) || !preg_match('/[^a-zA-Z0-9]/', $value)) {
                        $fail('The ' . $attribute . ' must contain at least one uppercase letter and one special character.');
                    }
                },
            ],
        ]);

        // ✅ Check if token and email match
        $employee = MasterEmployee::where('password_setup_token', $request->token)
            ->first();

        if (!$employee) {
            return response()->json([
                'message' => 'Invalid token or email.',
            ], 400);
        }

        $employee->update([
           "password" => Hash::make($request->password),
           "password_setup_token" => null,
        ]);

        $company = Company::find($employee->company_id);
        if ($company) {
            Config::set('database.connections.tenant.database', $company->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            $tenantEmployee = Employee::where("password_setup_token", $request->token)->first();
            $tenantEmployee->update([
                "password" => Hash::make($request->password),
                "password_setup_token" => null,
            ]);
            
            DB::disconnect('tenant');
            DB::purge('tenant');
        }

        return response()->json([
            'message' => 'Password has been set successfully.',
        ], 200);
    }
}

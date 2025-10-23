<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\Tenant\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
class ResetPasswordController extends Controller
{
    public function reset(Request $request)
    {
        $request->validate([
            'token' => 'required',
            'work_email' => 'required|email',
            'password' => [
                'required', 
                'string', 
                'min:8', 
                'confirmed',
                function ($attribute, $value, $fail) {
                    if (!preg_match('/[A-Z]/', $value) || !preg_match('/[^a-zA-Z0-9]/', $value)) {
                        $fail('The '.$attribute.' must contain at least one uppercase letter and one special character.');
                    }
                }
            ],
        ]);

        $credentials = [
            'work_email' => $request->work_email,
            'password' => $request->password,
            'password_confirmation' => $request->password_confirmation,
            'token' => $request->token
        ];
        \Log::error($credentials);
        $status = Password::broker('employees')->reset(
            $credentials,
            function ($user, $password) {
                $user->password = Hash::make($password);
                $user->save();

                $company = Company::find($user->company_id);
                if ($company) {
                    Config::set('database.connections.tenant.database', $company->database_name);
                    DB::purge('tenant');
                    DB::reconnect('tenant');

                    $employee = Employee::where("work_email", request()->work_email)->first();
                    $employee->password = Hash::make($password);
                    $employee->save();
                }
            }
        );
        \Log::error($status);
        return $status === Password::PASSWORD_RESET
            ? response()->json(['message' => __($status)], 200)
            : response()->json(['message' => __($status)], 400);
    }
}

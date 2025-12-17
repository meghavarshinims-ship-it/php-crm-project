<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Services\TenantService;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Cache;
use App\Models\CompanySubDomain;
class ForgotPasswordController extends Controller
{
    public function sendResetLinkEmail(Request $request)
    {
        $subdomain = $request->header('X-Tenant-Subdomain') ?? 'app';
        $request->validate([
            'work_email' => 'required|email',
        ]);
        $domain = $request->header('Origin'); // fallback
        
        
        $credentials = [
            'work_email' => $request->work_email
        ];
        Cache::put(
            'reset_url_'.$request->work_email,
            $domain,
            now()->addMinutes(1)
        );
        $host = parse_url($domain, PHP_URL_HOST);   // crm.gobuild.work
        $parts = explode('.', $host);
        $subdomain = $parts[0];  
        $sub_domain = CompanySubDomain::where('sub_domain', $subdomain)->first();
        $logo = !empty($sub_domain->logo)?$sub_domain->logo:config('app.url');
        $old_name = Config::get('app.name');
        Config::set('app.name', $sub_domain->company_name);  
        Cache::put(
            'reset_logo_'.$request->work_email,
            $logo,
            now()->addMinutes(1)
        );
        Cache::put(
            'reset_subdomain_'.$request->work_email,
            $sub_domain->logo,
            now()->addMinutes(1)
        );
        $status = Password::broker('employees')->sendResetLink($credentials);
        if($status === Password::RESET_LINK_SENT){
            Config::set('app.name', $old_name);
        }else{
            Config::set('app.name', $old_name);
        }
                
        return $status === Password::RESET_LINK_SENT
            ? response()->json(['message' => __($status)], 200)
            : response()->json(['message' => __($status)], 400);
    }
}

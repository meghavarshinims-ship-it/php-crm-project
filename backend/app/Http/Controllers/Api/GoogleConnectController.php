<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\Tenant\GoogleDriveIntegration;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use App\Models\Tenant\MediaStorageSetting;
use Google\Client as GoogleClient;
use Illuminate\Support\Str;
use Illuminate\Http\Request;
use App\Models\Reseller;
use App\Models\Company as MasterCompany;

class GoogleConnectController extends Controller
{
    protected function client(): GoogleClient
    {
        $client = new GoogleClient();
        $client->setClientId(config('services.google.client_id'));
        $client->setClientSecret(config('services.google.client_secret'));
        $client->setRedirectUri(config('services.google.redirect')); // Use exact configured URI
        $client->setAccessType('offline');
        $client->setPrompt('consent');
        $client->setScopes(['https://www.googleapis.com/auth/drive']);
        
        return $client;
    }

    public function connect(Request $request)
    {
        $userId = auth()->id();
        $integration = GoogleDriveIntegration::on('tenant')
            ->where('user_id', $userId)
            ->first();

        if ($integration) {
            return response()->json(['status' => 'connected']);
        }

        return $this->redirect($request);
    }

    public function redirect(Request $request)
    {
        $tenantIdentifier = $request->header('x-tenant') ?? $request->query('tenantname');
        
        if (!$tenantIdentifier) {
            return response()->json(['message' => 'Tenant identifier required'], 400);
        }
        
        $from = $request->query('from', 'media-storage');
        $state = ['tenant' => $tenantIdentifier,'user_id'=>auth()->id(), 'from' => $from];
        $client = $this->client();
        $client->setState(base64_encode(json_encode($state)));
        
        return response()->json(['url' => $client->createAuthUrl()]);
    }

    public function callback(Request $request)
    {
        try {
            $state = $request->input('state');
            $code = $request->input('code');
            $scope = $request->input('scope');
            
            if (!$state) {
                // Fallback to manual parsing only if request->input fails (e.g. unusual encoding)
                $uri = $_SERVER['REQUEST_URI'] ?? '';
                $parts = parse_url($uri);
                $params = [];
                if (!empty($parts['query'])) {
                    parse_str($parts['query'], $params);
                    $state = $params['state'] ?? null;
                    $code = $params['code'] ?? null;
                    $scope = $params['scope'] ?? null;
                }
            }
            
            // Debug output to verify
            // dd($uri, $parts, $params, $state, $code, $scope);
            
            if (!$state) {
                return response()->json(['message' => 'Tenant context missing in OAuth callback'], 400);
            }

            $stateData = json_decode(base64_decode($state), true);
            
            $tenantIdentifier = $stateData['tenant'] ?? null;

            if (!$tenantIdentifier) {
                return response()->json(['message' => 'Tenant identifier not found in state'], 400);
            }

            // Set tenant context
            $company = Company::on('mysql')->where('identifier', $tenantIdentifier)->first();

            if (!$company) {
                return response()->json(['message' => 'Tenant not found: ' . $tenantIdentifier], 404);
            }

            // Configure tenant connection
            Config::set('database.connections.tenant.database', $company->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            // Verify we can connect to tenant database
            try {
                DB::connection('tenant')->getPdo();
            } catch (\Exception $e) {
                return response()->json(['message' => 'Failed to connect to tenant database'], 500);
            }

            // Exchange authorization code for tokens
            $client = $this->client();
            $token = $client->fetchAccessTokenWithAuthCode($code);

            if (isset($token['error'])) {
                return response()->json(['message' => 'Google OAuth error: ' . $token['error_description']], 422);
            }

            if (!isset($token['refresh_token'])) {
                return response()->json(['message' => 'Could not obtain refresh token. Make sure to approve consent.'], 422);
            }

            // Save Google Drive configuration for this tenant
                $googleDriveIntegration = GoogleDriveIntegration::on('tenant')
                    ->where('user_id',  $stateData['user_id'])
                    ->first();
            if (!$googleDriveIntegration) {
                // $googleDriveIntegration = new GoogleDriveIntegration();
                // $googleDriveIntegration->id = (string) Str::uuid();
                
                $googleDriveIntegration = GoogleDriveIntegration::create([
                    'id' => Str::uuid(),
                    'user_id' => $stateData['user_id'],
                    "client_id" => config('services.google.client_id'),
                    "client_secret" => config('services.google.client_secret'),
                    "refresh_token" => $token['refresh_token'],
                ]);
            } else {
                $googleDriveIntegration->update([
                    "refresh_token" => $token['refresh_token']
                ]);
            }

            // $googleDriveIntegration->client_id = config('services.google.client_id');
            // $googleDriveIntegration->client_secret = config('services.google.client_secret');
            // $googleDriveIntegration->refresh_token = $token['refresh_token'];
            // $googleDriveIntegration->save();

            // Update media storage settings for this tenant
           $mediaStorage = MediaStorageSetting::on('tenant')
            ->where('user_id', $stateData['user_id'])
            ->first();

            if (!$mediaStorage) {
                $mediaStorage = MediaStorageSetting::create([
                    'id' => Str::uuid(),
                    'user_id' => $stateData['user_id'],
                    "provider" => MediaStorageSetting::PROVIDER_GOOGLE_DRIVE,
                    "status" => "connected",
                    "connected_at" => now(),
                ]);
            } else {
                $mediaStorage->update([
                    "provider" => MediaStorageSetting::PROVIDER_GOOGLE_DRIVE,
                     "status" => "connected",
                      "connected_at" => now(),
                ]);
            }

             $company = MasterCompany::where('identifier', $tenantIdentifier)->first();
            $reseller_url = config('app.frontend_url');
            if(!empty($company->reseller_id)){
                $is_reseller_chk = Reseller::where('id', $company->reseller_id)->first();
                if(!empty($is_reseller_chk->reseller_url)){ 
                    $reseller_url=$is_reseller_chk->reseller_url;
                }
            }
            
            $from = $stateData['from'] ?? 'media-storage';
            if ($from === 'integrations') {
                $url = $reseller_url . "/$tenantIdentifier/integrations?status=success&provider=google_drive";
            } else {
                $url = $reseller_url . "/$tenantIdentifier/media-storage/google-drive/home";
            }
            
            return redirect($url);
        } catch (\Exception $e) {
            \Log::error('Google OAuth callback failed: ' . $e->getMessage(), [
                'exception' => $e,
                'request' => $request->all()
            ]);

            return response()->json([
                'message' => 'Failed to complete Google OAuth process',
                'error' => config('app.debug') ? $e->getMessage() : 'Internal server error'
            ], 500);
        }
    }
}

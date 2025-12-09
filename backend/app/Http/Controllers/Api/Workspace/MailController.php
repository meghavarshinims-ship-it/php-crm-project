<?php

namespace App\Http\Controllers\Api\Workspace;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Email;
use Illuminate\Http\Request;
use Google\Client as GoogleClient;
use Google\Service\Gmail;
use Illuminate\Support\Facades\Http;
use App\Models\Tenant\Workspace\WorkspaceIntegration;
use App\Services\TenantService;
use App\Models\Tenant\Workspace\EmailCampaignSetting;

class MailController extends Controller
{
    /* ============================
     | GOOGLE CLIENT CONFIG
     |============================ */
    private function googleClient()
    {
        $client = new GoogleClient();
        $googlekey = $this->workspasekeys('google');

        $client->setAuthConfig([
            "web" => [
                "client_id" => $googlekey->client_id,
                "client_secret" => $googlekey->client_secret,
                "redirect_uris" => [$googlekey->redirect_uri],
                "auth_uri" => "https://accounts.google.com/o/oauth2/auth",
                "token_uri" => "https://oauth2.googleapis.com/token",
            ]
        ]);

        $client->addScope([
            Gmail::GMAIL_SEND,
            Gmail::GMAIL_MODIFY,
            "https://www.googleapis.com/auth/userinfo.email",
            "https://www.googleapis.com/auth/userinfo.profile",
            "openid"
        ]);

        $client->setRedirectUri($googlekey->redirect_uri);
        $client->setAccessType('offline');
        $client->setPrompt('consent select_account');

        return $client;
    }

    /* ============================
     | MICROSOFT AUTH URL
     |============================ */
    private function microsoftAuthUrl($state)
    {
        $microsoftkey = $this->workspasekeys('microsoft');
        $tenant   = $microsoftkey->tenant_id ?? 'common';
        $clientId = $microsoftkey->client_id;
        $redirect = urlencode($microsoftkey->redirect_uri);
        $scope    = urlencode("offline_access openid profile email User.Read Mail.Send");

        return "https://login.microsoftonline.com/$tenant/oauth2/v2.0/authorize"
            . "?client_id=$clientId"
            . "&response_type=code"
            . "&redirect_uri=$redirect"
            . "&response_mode=query"
            . "&scope=$scope"
            . "&state=$state";
    }
    public function redirect($type)
    {
        $state = encrypt(auth()->id());
        if ($type === 'google') {
            $client = $this->googleClient();
            $client->setState($state);
            return response()->json([
                'auth_url' => $client->createAuthUrl()
            ]);
        }
        if ($type === 'microsoft') {
            return response()->json([
                'auth_url' => $this->microsoftAuthUrl($state)
            ]);
        }

        return response()->json(['error' => 'Invalid provider'], 400);
    }

    /* ============================
     | CALLBACK HANDLER
     |============================ */
    public function callback(Request $request, $type)
    {
        /* ----------------------------
     | 1. Validate Required Inputs
     ---------------------------- */
        if (!$request->code) {
            return response()->json(["error" => "Missing authorization code"], 400);
        }

        if (!$request->state) {
            return response()->json(["error" => "Missing state"], 400);
        }

        /* ----------------------------
     | 2. Decrypt State → Get User ID
     ---------------------------- */
        try {
            $userId = decrypt($request->state);
        } catch (\Exception $e) {
            return response()->json(["error" => "Invalid state token"], 400);
        }

        /* ----------------------------
     | 3. Login The User
     ---------------------------- */
        auth()->loginUsingId($userId);

        if (!auth()->check()) {
            return response()->json(["error" => "User authentication failed"], 401);
        }

        /* ----------------------------
     | 4. Switch Tenant DB
     ---------------------------- */
        $tenantService = app(TenantService::class);

        \DB::purge('tenant');
        $tenantService->switchToTenantDatabase(auth()->user()->company);
        \DB::reconnect('tenant');

        
        if ($type === 'google') {

            $googlekey= $this->workspasekeys('google');
            $client = $this->googleClient();
            $token  = $client->fetchAccessTokenWithAuthCode($request->code);

            // Google user info
            $client->setAccessToken($token);
            $oauth2 = new \Google\Service\Oauth2($client);
            $userInfo = $oauth2->userinfo->get();

            // Save into DB
            EmailCampaignSetting::updateOrCreate(
                [
                    'email'              => $userInfo->email,
                ],
                [
                    'workspace_id' => $googlekey->workspace_id,
                    'provider'     => 'google',
                    'mail_mailer'        => 'google',
                    'mail_scheme'        => 'oauth2',
                    'mail_host'          => 'smtp.gmail.com',
                    'mail_port'          => 587,
                    'mail_username'      => $userInfo->email,
                    'mail_password'      => null,
                    'mail_from_address'  => $userInfo->email,
                    'mail_from_name'     => $userInfo->name,
                    'access_token'       => $token['access_token'],
                    'refresh_token'      => $token['refresh_token'] ?? null,
                    'scopes'             => json_encode($token['scope'] ?? []),
                    'token_expires_at'   => now()->addSeconds($token['expires_in']),
                    'status'             => 1,
                ]
            );

            return response()->json([
                "message" => "Google Connected & Saved",
                "email"   => $userInfo->email,
                "name"    => $userInfo->name,
                "token"   => $token
            ]);
        }


        /* ----------------------------
     | 6. Process MICROSOFT OAuth
     ---------------------------- */
        if ($type === 'microsoft') {
          
            $token = $this->getMicrosoftToken($request->code);
            $microsoftkey= $this->workspasekeys('microsoft');   

            if (isset($token['error'])) {
                return response()->json(["error" => $token], 400);
            }

            // Get user profile from Microsoft Graph
            $userInfo = Http::withToken($token['access_token'])
                ->get("https://graph.microsoft.com/v1.0/me")
                ->json();

            $email = $userInfo['mail'] ?? $userInfo['userPrincipalName'];

            // Save into DB
            EmailCampaignSetting::updateOrCreate(
                [
                    'email'              => $email,
                ],
                [
                    'workspace_id' => $microsoftkey->workspace_id,
                    'provider'     => 'microsoft',
                    'mail_mailer'        => 'microsoft',
                    'mail_scheme'        => 'oauth2',
                    'mail_host'          => 'smtp.office365.com',
                    'mail_port'          => 587,
                    'mail_username'      => $email,
                    'mail_password'      => null,
                    'mail_from_address'  => $email,
                    'mail_from_name'     => $userInfo['displayName'] ?? null,
                    'access_token'       => $token['access_token'],
                    'refresh_token'      => $token['refresh_token'] ?? null,
                    'scopes'             => json_encode($token['scope'] ?? ''),
                    'token_expires_at'   => now()->addSeconds($token['expires_in']),
                    'token_id'           => $userInfo['id'] ?? null,
                    'status'             => 1,
                ]
            );

            return response()->json([
                "message" => "Microsoft Connected & Saved",
                "email"   => $email,
                "name"    => $userInfo['displayName'] ?? null,
                "token"   => $token
            ]);
        }


        return response()->json(['error' => 'Invalid provider'], 400);
    }


    /* ============================
     | MICROSOFT TOKEN REQUEST
     |============================ */
    private function getMicrosoftToken($code)
    {

        $microsoftkey = $this->workspasekeys('microsoft');
        $tenantId = $microsoftkey->tenant_id ?? 'common';
        $url = "https://login.microsoftonline.com/" . $tenantId . "/oauth2/v2.0/token";

        $data = [
            "client_id"     => $microsoftkey->client_id,
            "client_secret" => $microsoftkey->client_secret,
            "code"          => $code,
            "grant_type"    => "authorization_code",
            "redirect_uri"  => $microsoftkey->redirect_uri,
            "scope"         => "offline_access openid profile email User.Read Mail.Send",
        ];

        return Http::asForm()->post($url, $data)->json();
    }

    /* ============================
     | MICROSOFT SEND EMAIL
     |============================ */
    private function sendMicrosoftMail($accessToken, $to)
    {
        $url = "https://graph.microsoft.com/v1.0/me/sendMail";

        $mailData = [
            "message" => [
                "subject" => "Hello from Microsoft Graph API",
                "body" => [
                    "contentType" => "Text",
                    "content" => "Email sent successfully using Microsoft Graph + Laravel!"
                ],
                "toRecipients" => [
                    ["emailAddress" => ["address" => $to]]
                ]
            ],
            "saveToSentItems" => true
        ];

        $response = Http::withToken($accessToken)->post($url, $mailData);

        return $response->json();
    }
    private function sendGoogleMail($token)
    {
        $client = $this->googleClient();
        $client->setAccessToken($token);

        $gmail = new Gmail($client);

        $rawMessageString =
            "From: you@gmail.com\r\n" .
            "To: recipient@example.com\r\n" .
            "Subject: Hello from Gmail API\r\n\r\n" .
            "Email sent using Google OAuth + Laravel!";

        $encodedMessage = rtrim(strtr(base64_encode($rawMessageString), '+/', '-_'), '=');

        $message = new Gmail\Message();
        $message->setRaw($encodedMessage);

        return $gmail->users_messages->send('me', $message);
    }
    private function workspasekeys($type)
    {
        $workspasekey = WorkspaceIntegration::where('provider', $type)->first();
        return $workspasekey;
    }
}

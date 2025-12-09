<?php

namespace App\Http\Controllers\Api\Workspace;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Google\Client as GoogleClient;
use Google\Service\Gmail;
use Illuminate\Support\Facades\Http;

class MailController extends Controller
{
    /* ============================
     | GOOGLE CLIENT CONFIG
     |============================ */
    private function googleClient()
    {
        $client = new GoogleClient();

        $client->setAuthConfig([
            "web" => [
                "client_id" => env('GOOGLE_CLIENT_ID'),
                "client_secret" => env('GOOGLE_CLIENT_SECRET'),
                "redirect_uris" => [env('GOOGLE_REDIRECT_URI')],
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

        $client->setRedirectUri(env('GOOGLE_REDIRECT_URI'));
        $client->setAccessType('offline');
        $client->setPrompt('consent select_account');

        return $client;
    }

    /* ============================
     | MICROSOFT AUTH URL
     |============================ */
    private function microsoftAuthUrl()
    {
        $tenant   = env('MICROSOFT_TENANT_ID');
        $clientId = env('MICROSOFT_CLIENT_ID');
        $redirect = urlencode(env('MICROSOFT_REDIRECT_URI'));
        $scope    = urlencode("offline_access openid profile email User.Read Mail.Send");

        return "https://login.microsoftonline.com/$tenant/oauth2/v2.0/authorize"
            . "?client_id=$clientId"
            . "&response_type=code"
            . "&redirect_uri=$redirect"
            . "&response_mode=query"
            . "&scope=$scope";
    }

    /* ============================
     | RETURN AUTH URL (Google/Microsoft)
     |============================ */
    public function redirect($type)
    {
        if ($type === 'google') {
            return response()->json([
                'auth_url' => $this->googleClient()->createAuthUrl()
            ]);
        }

        if ($type === 'microsoft') {
            return response()->json([
                'auth_url' => $this->microsoftAuthUrl()
            ]);
        }

        return response()->json(['error' => 'Invalid provider'], 400);
    }

    /* ============================
     | CALLBACK HANDLER
     |============================ */
    public function callback(Request $request, $type)
    {
        if (!$request->code) {
            return response()->json(["error" => "Missing authorization code"], 400);
        }

        /* ---------------- GOOGLE ---------------- */
        if ($type === 'google') {

            $client = $this->googleClient();
            $token  = $client->fetchAccessTokenWithAuthCode($request->code);

            // Send test mail
            $this->sendGoogleMail($token);

            return response()->json([
                "message" => "Google Connected + Email Sent Successfully",
                "token"   => $token
            ]);
        }

        /* --------------- MICROSOFT -------------- */
        if ($type === 'microsoft') {

            $token = $this->getMicrosoftToken($request->code);

            if (isset($token['error'])) {
                return response()->json(["error" => $token], 400);
            }

            // Send test mail
            $this->sendMicrosoftMail($token['access_token'], 'poovarasan1234@gmail.com');

            return response()->json([
                "message" => "Microsoft Connected + Email Sent Successfully"
            ]);
        }

        return response()->json(['error' => 'Invalid provider'], 400);
    }

    /* ============================
     | MICROSOFT TOKEN REQUEST
     |============================ */
    private function getMicrosoftToken($code)
    {
        $url = "https://login.microsoftonline.com/" . env('MICROSOFT_TENANT_ID') . "/oauth2/v2.0/token";

        $data = [
            "client_id"     => env('MICROSOFT_CLIENT_ID'),
            "client_secret" => env('MICROSOFT_CLIENT_SECRET'),
            "code"          => $code,
            "grant_type"    => "authorization_code",
            "redirect_uri"  => env('MICROSOFT_REDIRECT_URI'),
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

    /* ============================
     | GOOGLE SEND EMAIL
     |============================ */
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
}

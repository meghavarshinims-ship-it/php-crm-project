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
        $tenant     = env('MICROSOFT_TENANT_ID');
        $clientId   = env('MICROSOFT_CLIENT_ID');
        $redirect   = urlencode(env('MICROSOFT_REDIRECT_URI'));
        $scope      = urlencode("offline_access openid profile email User.Read Mail.Send");

        return "https://login.microsoftonline.com/$tenant/oauth2/v2.0/authorize"
            . "?client_id=$clientId"
            . "&response_type=code"
            . "&redirect_uri=$redirect"
            . "&response_mode=query"
            . "&scope=$scope";
    }

    /* ============================
     | REDIRECT TO PROVIDER
     |============================ */
    public function redirect($type)
    {
        // dd($type);
        if ($type === 'google') {
            $client = $this->googleClient();
            return redirect($client->createAuthUrl());
        }

        if ($type === 'microsoft') {
            return redirect($this->microsoftAuthUrl());
        }

        return response()->json(['error' => 'Invalid provider'], 400);
    }

    /* ============================
     | CALLBACK HANDLER
     |============================ */
    public function callback(Request $request, $type)
    {
        // dd($request->all());
        if ($type === 'google') {

            $client = $this->googleClient();
            $token = $client->fetchAccessTokenWithAuthCode($request->code);
            $this->sendGoogleMail($token);
            return response()->json([
                "message" => "Google Connected + Email Sent",
                "token" => $token
            ]);
        }

        if ($type === 'microsoft') {
            $token['access_token'] = 'eyJ0eXAiOiJKV1QiLCJub25jZSI6ImFRN01Kd19KdVpSdTd6TE1PbXJuUUNHc08tX0hZQnhMbWVEcEQwZDhDZjAiLCJhbGciOiJSUzI1NiIsIng1dCI6InJ0c0ZULWItN0x1WTdEVlllU05LY0lKN1ZuYyIsImtpZCI6InJ0c0ZULWItN0x1WTdEVlllU05LY0lKN1ZuYyJ9.eyJhdWQiOiIwMDAwMDAwMy0wMDAwLTAwMDAtYzAwMC0wMDAwMDAwMDAwMDAiLCJpc3MiOiJodHRwczovL3N0cy53aW5kb3dzLm5ldC9jYjNhMmQ2MS0wOGVhLTQxNmYtYWE0Mi1iMDk1M2JmZjg4MmQvIiwiaWF0IjoxNzY0ODQxMTk4LCJuYmYiOjE3NjQ4NDExOTgsImV4cCI6MTc2NDg0NjIzNywiYWNjdCI6MCwiYWNyIjoiMSIsImFjcnMiOlsicDEiXSwiYWlvIjoiQVpRQWEvOGFBQUFBM2R0aFVNWDRIbnVub2ZxYXdZTDV4OVArcFNxc2tCbEhUVzd6RUMvbWIrRGRKcmFUSTQwWldIakZIUnNmVzNHUnZINXhXa0YvRndUNkhzMDdCVTJVTzlOTncvbDJ6QXBBaUJlOUMra1p0K3JUZi9kUWcwNFdtN1ZIenRKenhKQlRPT2Q3K3ZuK2ZpZ3l1cjJpT3dkbUhrOGlzWkdCQ3JwNE00aTlLNGh5cS80NWNra3dGTy85S0pyNXAvZitoU084IiwiYW1yIjpbInB3ZCIsIm1mYSJdLCJhcHBfZGlzcGxheW5hbWUiOiJ0ZXN0aW5nIiwiYXBwaWQiOiI1MGRhNmJjYy02ZmYwLTQzZWItOWI5Yy02ZWY1Y2E2M2I4N2EiLCJhcHBpZGFjciI6IjEiLCJmYW1pbHlfbmFtZSI6IkciLCJnaXZlbl9uYW1lIjoiUG9vdmFyYXNhbiIsImlkdHlwIjoidXNlciIsImlwYWRkciI6IjIwMi44My4xNi4yMjciLCJuYW1lIjoiUG9vdmFyYXNhbiBHIiwib2lkIjoiN2Y0ZTYwMDYtZjAzZi00NGQ0LThlYjAtNjFjYmU1YzZkNzU5IiwicGxhdGYiOiIzIiwicHVpZCI6IjEwMDMyMDA0REVFMkRDOEYiLCJyaCI6IjEuQVgwQVlTMDZ5LW9JYjBHcVFyQ1ZPXy1JTFFNQUFBQUFBQUFBd0FBQUFBQUFBQUJWQVZWOUFBLiIsInNjcCI6ImVtYWlsIE1haWwuU2VuZCBvcGVuaWQgcHJvZmlsZSBVc2VyLlJlYWQiLCJzaWQiOiIwMGI3OTgxOS0wN2FlLWZhMWQtZDk5Ni04Nzk5YTE0MGYyNDUiLCJzaWduaW5fc3RhdGUiOlsia21zaSJdLCJzdWIiOiJKQTFtc1REMEF0QWpydjVVSXRVa3R0UE5rVkVfN1VxTmYtTG9qOGNEQVJRIiwidGVuYW50X3JlZ2lvbl9zY29wZSI6Ik5BIiwidGlkIjoiY2IzYTJkNjEtMDhlYS00MTZmLWFhNDItYjA5NTNiZmY4ODJkIiwidW5pcXVlX25hbWUiOiJwb292YXJhc2FuQHNrYWRpdHMuY29tIiwidXBuIjoicG9vdmFyYXNhbkBza2FkaXRzLmNvbSIsInV0aSI6IkpONG0yVlloOVV1cVhjZVdlaGRXQUEiLCJ2ZXIiOiIxLjAiLCJ3aWRzIjpbImI3OWZiZjRkLTNlZjktNDY4OS04MTQzLTc2YjE5NGU4NTUwOSJdLCJ4bXNfYWNkIjoxNzY0NzY3MzI1LCJ4bXNfYWN0X2ZjdCI6IjMgOSIsInhtc19mdGQiOiJJai1WR09haHFkNlhtN1dYQzRkODBIbUdmMDFHU2d4dlFhUmRWQWN5a0RNQmRYTnpiM1YwYUMxa2MyMXoiLCJ4bXNfaWRyZWwiOiIyNCAxIiwieG1zX3N0Ijp7InN1YiI6IlNqTzA3M291WFJwRWVKa0ZtTTRRclVWdU9GZzRQRnVub3NiMElDeTItbW8ifSwieG1zX3N1Yl9mY3QiOiIzIDEwIiwieG1zX3RjZHQiOjE2NDgyMTczMzEsInhtc190bnRfZmN0IjoiMyAyIn0.roWkD5kJt8_aD9FrmCTyRvJI0q2CSq1LFySDehi65Ar4LguDB10y6HbAVrSb1JHhkdUgniTdrRmWWPZUI77OtmCc66xnexf_N-KiCd9jfayGFWD1jULsZbaG919o8ga8Cu76oC7H0nr5-BXe8d0G89uVJjSuvMqxj88fEm65Sryniln1r_SCiZIQgGZWSR1nN2TUHFKiOfVT7tYgtWbL4zPtG45afWhkXlb82sbexfIFSs_fQ_03zhw_2kOS97-eYGzcecgmBGPlauFjudERlAQBs5VMFtktXj9rLFp0L0HIBdzxbSaW8v5bzjxPFtUa4K0uwX_vjGYo3f3_2x2tFQ';
           
            $this->sendMicrosoftMail($token['access_token'], 'povarasan1234@gmail.com');
            return response()->json([
                "message" => "Microsoft Connected + Email Sent",
                // "token" => $token
            ]);
        }

        return response()->json(['error' => 'Invalid provider'], 400);
    }

    /* ============================
     | MICROSOFT: GET ACCESS TOKEN
     |============================ */
    private function getMicrosoftToken($code)
    {
        $url = "https://login.microsoftonline.com/" . env('MICROSOFT_TENANT_ID') . "/oauth2/v2.0/token";

        $data = [
            "client_id" => env('MICROSOFT_CLIENT_ID'),
            "client_secret" => env('MICROSOFT_CLIENT_SECRET'),
            "code" => $code,
            "grant_type" => "authorization_code",
            "redirect_uri" => env('MICROSOFT_REDIRECT_URI'),
            "scope" => "offline_access openid profile email User.Read Mail.Send",
        ];

        $response = Http::asForm()->post($url, $data);

        return $response->json();
    }

    /* ============================
     | MICROSOFT: SEND EMAIL
     |============================ */
    private function sendMicrosoftMail($accessToken, $to)
    {
        $url = "https://graph.microsoft.com/v1.0/me/sendMail";

        $mailData = [
            "message" => [
                "subject" => "Hello from Microsoft Graph API (No SDK)",
                "body" => [
                    "contentType" => "Text",
                    "content" => "Email sent successfully using Microsoft Graph REST API!"
                ],
                "toRecipients" => [
                    [
                        "emailAddress" => [
                            "address" => $to
                        ]
                    ]
                ]
            ],
            "saveToSentItems" => true
        ];

        $response = Http::withToken($accessToken)
            ->post($url, $mailData);
            dd($response);

        return $response->json();
    }

    /* ============================
     | GOOGLE: SEND EMAIL
     |============================ */
    private function sendGoogleMail($token)
    {
        $client = $this->googleClient();
        $client->setAccessToken($token);

        $gmail = new Gmail($client);

        $messageText = "From: you@gmail.com\r\n";
        $messageText .= "To: recipient@example.com\r\n";
        $messageText .= "Subject: Hello from Gmail API\r\n\r\n";
        $messageText .= "Email sent using Google OAuth + Laravel!";

        $mime = base64_encode($messageText);

        $message = new Gmail\Message();
        $message->setRaw($mime);

        return $gmail->users_messages->send('me', $message);
    }
}

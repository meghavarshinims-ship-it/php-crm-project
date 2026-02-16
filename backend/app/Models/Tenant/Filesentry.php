<?php

namespace App\Models\Tenant;

use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Log;

class Filesentry extends Model
{
    use SoftDeletes, AuditableFieldsTrait;

    protected $connection = 'tenant';

    public $incrementing = false; // <- Important, UUID is not auto-increment
    protected $keyType = 'string'; // <- UUID is stored as string

    protected $guarded = [];

    protected $casts = [
        'token_expires_at' => 'datetime',
    ];

    protected $hidden = [
        'password',
    ];

    public static function register($username, $email, $password, $identifier, $user_id = 1, $shouldEncrypt = true)
    {
        
        
        $url = config("services.filesentry.url") . "/api/signup";

        $response = Http::withHeaders([
            'X-Source-System' => 'arches-crm',
                'X-Tenant'        => $identifier,
            ])
            ->asMultipart()->post($url, [
                'username' => $username,
                'Email' => $email,
                'password' => $password
            ]);

        Log::info('Filesentry Registration Request', [
            'url' => $url,
            'headers' => [
                'X-Source-System' => 'arches-crm',
                'X-Tenant' => $identifier,
            ],
            'payload' => [
                'username' => $username,
                'Email' => $email,
            ]
        ]);

        $encryptedPassword = $shouldEncrypt ? encrypt($password) : $password;

        $encryptedPassword = encrypt("archesconstructioncrm@987");


        Log::info('Filesentry Registration Raw Response', [
            'status' => $response->status(),
            'body' => $response->body()
        ]);

        // Check if request was successful
        if ($response->successful()) {
            $data = $response->json();
            
            Log::info('Filesentry Parsed Response Data', ['data' => $data]);

            // Check if the API response indicates success
            if (isset($data['success']) && $data['success'] === true) {

                $token = $data["data"][0]['token'] ?? null;
                
                Log::info('Filesentry Token Extraction', [
                    'token_found' => !empty($token),
                    'token_length' => strlen($token ?? ''),
                    'user_id' => $data["data"][0]['user_id'] ?? null
                ]);

                $filesentry = self::create([
                    'id' => Str::uuid(),
                    "filesentry_user_id" => $data["data"][0]['user_id'] ?? null,
                    "email" => $data["data"][0]['email'] ?? null,
                    "username" => $data["data"][0]['username'] ?? null,
                    "password" => $encryptedPassword,
                    "token" => $data["data"][0]['token'] ?? null,
                    "is_completed" => true,
                    "user_id" => $user_id
                ]);

                Log::info('Filesentry Record Created', ['id' => $filesentry->id, 'token_saved' => !empty($filesentry->token)]);

                $mediaSetting = MediaStorageSetting::where('user_id', $user_id)->first();
         
                if (!$mediaSetting) {
                    MediaStorageSetting::create([
                        'id' => Str::uuid(),
                         "user_id" => $user_id,
                        "provider" => MediaStorageSetting::PROVIDER_FILESENTRY,
                        "status" => "connected",
                        "connected_at" => now(),
                    ]);
                }

                if ($mediaSetting) {
                    $mediaSetting->update([
                        "provider" => MediaStorageSetting::PROVIDER_FILESENTRY,
                    ]);
                }

                return [
                    'success' => true,
                    'status' => $response->status(),
                    'data' => $filesentry,
                    'message' => $data['msg'] ?? 'Registration successful'
                ];
            } else {
                Log::warning('Filesentry API returned success=false', ['data' => $data]);
            }
        } else {
            Log::error('Filesentry API Request Failed', ['status' => $response->status(), 'body' => $response->body()]);
        }

        $filesentry = self::create([
            'id' => Str::uuid(),
            "filesentry_user_id" => null,
            "email" => $email,
            "username" => $username,
            "password" => $encryptedPassword,
            "token" => null,
            "is_completed" => false,
            "user_id" => $user_id
        ]);

        // Handle error
        return [
            'error' => true,
            'status' => $response->status(),
            'message' => $response->body() ?? 'Registration failed'
        ];
    }
}

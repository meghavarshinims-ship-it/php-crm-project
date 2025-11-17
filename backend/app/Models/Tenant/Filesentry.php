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

    public static function register($username, $email, $password, $identifier,$user_id=1)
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

        $encryptedPassword = encrypt($password);

        // Check if request was successful
        if ($response->successful()) {
            $data = $response->json();
            
            // Check if the API response indicates success
            if (isset($data['success']) && $data['success'] === true) {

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
            }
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

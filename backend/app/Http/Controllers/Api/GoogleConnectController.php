<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\GoogleDriveIntegration;
use App\Models\Tenant\MediaStorageSetting;
use Google\Client as GoogleClient;
use Illuminate\Support\Str;
use Illuminate\Http\Request;

class GoogleConnectController extends Controller
{
    protected function client(): GoogleClient
    {
        $client = new GoogleClient();
        $client->setClientId(config('services.google.client_id'));
        $client->setClientSecret(config('services.google.client_secret'));
        $client->setRedirectUri(config('services.google.redirect'));
        $client->setAccessType('offline');
        $client->setPrompt('consent');
        $client->setScopes(['https://www.googleapis.com/auth/drive']);
        return $client;
    }

    public function redirect()
    {
        return response()->json(['url' => $this->client()->createAuthUrl()]);
    }

    public function callback(Request $request)
    {
        $client = $this->client();
        $token  = $client->fetchAccessTokenWithAuthCode($request->query('code'));

        if (!isset($token['refresh_token'])) {
            return response()->json(['message' => 'Could not obtain refresh token. Make sure to approve consent.'], 422);
        }

        // Save / upsert Google Drive config for this tenant
        $g = GoogleDriveIntegration::query()->first();
        if (!$g) $g = new GoogleDriveIntegration(['id' => (string) Str::uuid()]);

        $g->client_id = config('services.google.client_id');
        $g->client_secret = config('services.google.client_secret');   // mutator -> *_enc
        $g->refresh_token = $token['refresh_token'];                   // mutator -> *_enc
        $g->save();

        // Mark storage active for this tenant
        $mediaStorage = MediaStorageSetting::first();
        if (!$mediaStorage) $mediaStorage = new MediaStorageSetting();
        $mediaStorage->provider = MediaStorageSetting::PROVIDER_GOOGLE_DRIVE;
        $mediaStorage->status   = 'connected';
        $mediaStorage->connected_at = now();
        $mediaStorage->save();

        return response()->json(['message' => 'Google Drive connected']);
    }
}

<?php

namespace App\Services;

use App\Models\Tenant\Filesentry;
use App\Models\Tenant\FileSentryIntegration;
use App\Models\Tenant\GoogleDriveIntegration;
use App\Models\Tenant\DropboxIntegration;
use App\Models\Tenant\MediaStorageSetting;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Arr;
use Illuminate\Http\Exceptions\HttpResponseException;

class TenantStorageResolver
{
    public function status(): array
    {
        $userId = auth()->id();
        $initialCheckGoogleDrive = GoogleDriveIntegration::where('user_id', $userId)->first();
        $initialCheckFilesentry = Filesentry::where('user_id', $userId)->first();
        $initialCheckDropbox = DropboxIntegration::where('user_id', $userId)->first();
        $setting = MediaStorageSetting::where('user_id', $userId)->first();

        // Baseline status
        $response = [
            'connected' => false,
            'provider'  => $setting ? ($setting->provider ?? 'none') : 'none',
            'is_google_connected' => (bool)$initialCheckGoogleDrive,
            'is_dropbox_connected' => (bool)$initialCheckDropbox,
            'is_filesentry_connected' => (bool)$initialCheckFilesentry,
            'current_provider'  => $setting->provider
        ];

        // Specific disconnect check logic from original code, preserved but simplified
        if (!$initialCheckGoogleDrive && $setting && $setting->provider == MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
             return array_merge($response, ['provider' => 'none']);
        }

        if (!$initialCheckFilesentry && $setting && $setting->provider == MediaStorageSetting::PROVIDER_FILESENTRY) {
             return array_merge($response, ['provider' => 'none']);
        }

        if (!$initialCheckDropbox && $setting && $setting->provider == MediaStorageSetting::PROVIDER_DROPBOX) {
             return array_merge($response, ['provider' => 'none']);
        }

        if (!$setting || $setting->provider === 'none' || $setting->status !== 'connected') {
            $response['connected'] = false;
            return $response;
        }

        $response['connected'] = true;
        return $response;
    }

    public function disk()
    {
        $setting = MediaStorageSetting::where('user_id', auth()->id())->first();

        if (!$setting || $setting->status !== 'connected') {
            throw new HttpResponseException(response()->json([
                'status'  => 'not_connected',
                'message' => 'No storage provider connected for this tenant.',
            ], 422));
        }

        if ($setting->provider === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            $conf = GoogleDriveIntegration::where('user_id', auth()->id())->firstOrFail();

            return Storage::build([
                'driver'       => 'google',
                'clientId'     => $conf->client_id,
                'clientSecret' => $conf->client_secret,      // decrypted accessor
                'refreshToken' => $conf->refresh_token,      // decrypted accessor
                'folderId'     => $setting->root_folder_id ?: $conf->root_folder_id,
            ]);
        }

        if ($setting->provider === 'filesentry') {
            $conf = Filesentry::where('user_id', auth()->id())->firstOrFail();

            return Storage::build([
                'driver' => 's3',
                'key'    => $conf->access_key,
                'secret' => $conf->secret_key,
                'region' => $conf->region ?: 'auto',
                'bucket' => $conf->bucket,
                'endpoint' => $conf->endpoint,
                'use_path_style_endpoint' => $conf->use_path_style,
                'root' => $setting->root_path ?: $conf->root_path, // optional prefix under bucket
                'throw' => true,
            ]);
        }

        if ($setting->provider === MediaStorageSetting::PROVIDER_DROPBOX) {
            $conf = DropboxIntegration::where('user_id', auth()->id())->firstOrFail();

            return Storage::build([
                'driver' => 'dropbox',
                'authorization_token' => $conf->access_token,
                'root' => $setting->root_path ?: $conf->root_path,
            ]);
        }

        throw new HttpResponseException(response()->json([
            'status' => 'not_connected',
            'message' => 'Unsupported provider.',
        ], 422));
    }
}

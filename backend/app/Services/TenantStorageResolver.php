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
        $initialCheckGoogleDrive = GoogleDriveIntegration::where('user_id', auth()->id())->first();
        $initialCheckFilesentry = Filesentry::where('user_id', auth()->id())->first();
        $initialCheckDropbox = DropboxIntegration::where('user_id', auth()->id())->first();
        $setting = MediaStorageSetting::where('user_id', auth()->id())->first();

        if (!$initialCheckGoogleDrive && $setting) {
            if ($setting->provider == MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
                return [
                    'connected' => false, 
                    'provider' => $initialCheckGoogleDrive ? ($setting->provider ?? 'none') : 'none'
                ];
            }
        }

        if (!$initialCheckFilesentry && $setting) {
            if ($setting->provider == MediaStorageSetting::PROVIDER_FILESENTRY) {
                return [
                    'connected' => false, 
                    'provider' => $initialCheckFilesentry ? ($setting->provider ?? 'none') : 'none'
                ];
            }
        }

        if (!$initialCheckDropbox && $setting) {
            if ($setting->provider == MediaStorageSetting::PROVIDER_DROPBOX) {
                return [
                    'connected' => false, 
                    'provider' => $initialCheckDropbox ? ($setting->provider ?? 'none') : 'none'
                ];
            }
        }

        if (!$setting || $setting->provider === 'none' || $setting->status !== 'connected') {
            return ['connected' => false, 'provider' => $setting->provider ?? 'none'];
        }

        return ['connected' => true,  'provider' => $setting->provider];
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

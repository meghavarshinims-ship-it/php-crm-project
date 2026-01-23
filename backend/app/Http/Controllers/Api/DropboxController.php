<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\DropboxIntegration;
use App\Models\Tenant\MediaStorageSetting;
use App\Services\TenantStorageResolver;
use App\Models\Master\MasterCompany;
use App\Models\Tenant\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Helpers\DynamicTranslator;

class DropboxController extends Controller
{
    public function __construct(private TenantStorageResolver $resolver) {}

    public function getAuthUrl(Request $request)
    {
        $tenantId = $request->header('X-Tenant') ?: $request->input('tenant_id');
        $employeeId = auth()->id();

        $state = base64_encode(json_encode([
            'tenant_id' => $tenantId,
            'employee_id' => $employeeId,
        ]));

        $url = "https://www.dropbox.com/oauth2/authorize?" . http_build_query([
            'client_id' => config('services.dropbox.client_id'),
            'response_type' => 'code',
            'redirect_uri' => config('services.dropbox.redirect_uri'),
            'state' => $state,
            'token_access_type' => 'offline', // For refresh token
        ]);

        return response()->json(['url' => $url]);
    }

    public function callback(Request $request)
    {
        $code = $request->input('code');
        $stateData = json_decode(base64_decode($request->input('state')), true);

        if (!$code || !$stateData) {
            return response()->json(['message' => 'Invalid request'], 400);
        }

        $tenantIdentifier = $stateData['tenant_id'];
        $employeeId = $stateData['employee_id'];

        // Switch to tenant database
        $company = MasterCompany::where('identifier', $tenantIdentifier)->first();
        if (!$company) {
            return response()->json(['message' => 'Tenant not found'], 404);
        }

        Config::set('database.connections.tenant.database', $company->database_name);
        DB::purge('tenant');
        DB::reconnect('tenant');

        // Exchange code for token
        $response = Http::asForm()->post('https://api.dropboxapi.com/oauth2/token', [
            'code' => $code,
            'grant_type' => 'authorization_code',
            'client_id' => config('services.dropbox.client_id'),
            'client_secret' => config('services.dropbox.client_secret'),
            'redirect_uri' => config('services.dropbox.redirect_uri'),
        ]);

        if (!$response->successful()) {
            return response()->json(['message' => 'Failed to exchange token', 'details' => $response->json()], 400);
        }

        $data = $response->json();

        // Get User Info
        $accountInfo = Http::withToken($data['access_token'])
            ->post('https://api.dropboxapi.com/2/users/get_current_account');

        $user = $accountInfo->json();

        // Save Integration
        DropboxIntegration::on('tenant')->updateOrCreate(
            ['id' => (string) Str::uuid()], // Using UUID as per models
            [
                'dropbox_user_id' => $user['account_id'],
                'access_token'    => $data['access_token'],
                'refresh_token'   => $data['refresh_token'] ?? null,
                'token_expires_at'=> isset($data['expires_in']) ? now()->addSeconds($data['expires_in']) : null,
                'account_email'   => $user['email'],
                'account_name'    => $user['name']['display_name'],
                'connected_by'    => $employeeId,
                'root_path'       => '', // default root
            ]
        );

        // Update MediaStorageSetting
        MediaStorageSetting::on('tenant')->updateOrCreate(
            ['id' => (string) Str::uuid()],
            [
                'provider' => MediaStorageSetting::PROVIDER_DROPBOX,
                'status'   => 'connected',
                'connected_at' => now(),
            ]
        );

        $reseller_url = config('app.frontend_url');
        return redirect($reseller_url . "/$tenantIdentifier/integrations?provider=dropbox&status=success");
    }

    public function listFiles(Request $request)
    {
        $lang = $request->input('lang', 'en');
        $path = $request->input('folder', ''); // Dropbox root is empty string
        $cursor = $request->input('cursor');

        try {
            $token = $this->getValidToken();

            if ($cursor) {
                $response = Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/list_folder/continue', [
                        'cursor' => $cursor,
                    ]);
            } else {
                $response = Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/list_folder', [
                        'path' => $path === 'root' ? '' : $path,
                        'recursive' => false,
                        'include_media_info' => true,
                    ]);
            }

            if (!$response->successful()) {
                throw new \Exception($response->body());
            }

            $data = $response->json();
            $formatted = [];

            foreach ($data['entries'] as $entry) {
                if ($entry['.tag'] === 'file') {
                    $formatted[] = [
                        'id' => $entry['id'],
                        'name' => $entry['name'],
                        'mimetype' => pathinfo($entry['name'], PATHINFO_EXTENSION),
                        'size' => $entry['size'],
                        'size_formatted' => $this->formatFileSize($entry['size']),
                        'timestamp' => $entry['server_modified'],
                        'path' => $entry['path_display'],
                        'fromType' => 'DROPBOX',
                    ];
                }
            }

            return response()->json([
                'data' => $formatted,
                'nextPageToken' => $data['cursor'] ?? null,
                'has_more' => $data['has_more'],
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 403);
        }
    }

    public function listFolders(Request $request)
    {
        $path = $request->input('folder', '');

        try {
            $token = $this->getValidToken();

            $response = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/list_folder', [
                    'path' => $path === 'root' ? '' : $path,
                    'recursive' => false,
                ]);

            if (!$response->successful()) {
                throw new \Exception($response->body());
            }

            $data = $response->json();
            $folders = [];

            foreach ($data['entries'] as $entry) {
                if ($entry['.tag'] === 'folder') {
                    $folders[] = [
                        'id' => $entry['path_display'],
                        'name' => $entry['name'],
                        'path' => $entry['path_display'],
                    ];
                }
            }

            return response()->json([
                'folders' => $folders,
                'current_folder' => $path,
                'breadcrumbs' => $this->buildBreadcrumbs($path),
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 403);
        }
    }

    private function buildBreadcrumbs($path)
    {
        if (!$path || $path === '/') return [['id' => 'root', 'name' => 'Dropbox']];

        $parts = array_filter(explode('/', $path));
        $breadcrumbs = [['id' => 'root', 'name' => 'Dropbox']];
        $currentPath = '';

        foreach ($parts as $part) {
            $currentPath .= '/' . $part;
            $breadcrumbs[] = [
                'id' => $currentPath,
                'name' => $part,
            ];
        }

        return $breadcrumbs;
    }

    private function getValidToken()
    {
        $integration = DropboxIntegration::on('tenant')->firstOrFail();

        if ($integration->token_expires_at && $integration->token_expires_at->isPast()) {
            return $this->refreshToken($integration);
        }

        return $integration->access_token;
    }

    private function refreshToken($integration)
    {
        $response = Http::asForm()->post('https://api.dropboxapi.com/oauth2/token', [
            'grant_type' => 'refresh_token',
            'refresh_token' => $integration->refresh_token,
            'client_id' => config('services.dropbox.client_id'),
            'client_secret' => config('services.dropbox.client_secret'),
        ]);

        if (!$response->successful()) {
            throw new \Exception('Failed to refresh token');
        }

        $data = $response->json();
        $integration->access_token = $data['access_token'];
        if (isset($data['expires_in'])) {
            $integration->token_expires_at = now()->addSeconds($data['expires_in']);
        }
        $integration->save();

        return $data['access_token'];
    }

    private function formatFileSize($bytes)
    {
        if ($bytes == 0) return '0 B';
        $units = ['B', 'KB', 'MB', 'GB', 'TB'];
        $pow = floor(log($bytes, 1024));
        return round($bytes / pow(1024, $pow), 2) . ' ' . $units[$pow];
    }
    public function delete($id)
    {
        $status = $this->resolver->status();

        if ($status['provider'] === MediaStorageSetting::PROVIDER_DROPBOX) {
            try {
                $token = $this->getValidToken();

                $response = Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/delete_v2', [
                        'path' => $id,
                    ]);

                if (!$response->successful()) {
                    throw new \Exception($response->body());
                }

                return response()->json(['message' => 'Moved to trash']);
            } catch (\Exception $e) {
                return response()->json(['error' => $e->getMessage()], 403);
            }
        }

        return response()->json(['error' => 'Provider not supported'], 400);
    }

    public function listTrash(Request $request)
    {
        $lang = $request->input('lang', 'en');
        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_DROPBOX) {
            return response()->json(['data' => [], 'meta' => []]);
        }

        try {
            $token = $this->getValidToken();

            // Using search_v2 to find deleted files
            $response = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/search_v2', [
                    'query' => $request->input('search', ''), // Empty query matches all if allowed, or specific search
                    'options' => [
                        'file_status' => 'deleted',
                        'filename_only' => true,
                        'max_results' => (int) $request->input('per_page', 50)
                    ]
                ]);

            if (!$response->successful()) {
                throw new \Exception($response->body());
            }

            $data = $response->json();
            $formatted = [];
            
            // Matches are in ['matches']
            foreach ($data['matches'] as $match) {
                $meta = $match['metadata']['metadata'] ?? $match['metadata'];

                if (!isset($meta['name'])) continue;

                $formatted[] = [
                    'id' => $meta['path_display'] ?? $meta['path_lower'] ?? $meta['name'], 
                    'name' => $meta['name'],
                    'mimetype' => isset($meta['name']) ? pathinfo($meta['name'], PATHINFO_EXTENSION) : 'unknown',
                    'size' => $meta['size'] ?? 0,
                    'size_formatted' => $this->formatFileSize($meta['size'] ?? 0),
                    'timestamp' => $meta['server_modified'] ?? null,
                    'date_formatted' => $this->formatDate($meta['server_modified'] ?? null),
                    'path' => $meta['path_display'] ?? '',
                    'fromType' => 'DROPBOX',
                    'is_folder' => ($meta['.tag'] ?? '') === 'folder',
                ];
            }

            return response()->json([
                'data' => $formatted,
                'meta' => [
                    'per_page' => (int) $request->input('per_page', 50),
                    'has_more' => $data['has_more'] ?? false
                ],
                'current_folder' => 'trash'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'error' => 'dropbox_error',
                'message' => $e->getMessage()
            ], 403);
        }
    }

    public function restore($id)
    {
        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_DROPBOX) {
            return response()->json(['message' => 'Not supported'], 422);
        }

        try {
            $token = $this->getValidToken();

            // 1. Get revisions to find the latest valid one
            $revResponse = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/list_revisions', [
                    'path' => $id,
                    'limit' => 1
                ]);

            if (!$revResponse->successful()) {
                throw new \Exception('Could not list revisions: ' . $revResponse->body());
            }

            $revData = $revResponse->json();
            $entries = $revData['entries'] ?? [];
            
            if (empty($entries)) {
                 throw new \Exception('No revisions found to restore');
            }

            $latestRev = $entries[0]['rev'];

            // 2. Restore
            $response = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/restore', [
                    'path' => $id,
                    'rev' => $latestRev
                ]);

            if (!$response->successful()) {
                throw new \Exception('Restore failed: ' . $response->body());
            }

            return response()->json(['message' => 'Restored']);

        } catch (\Exception $e) {
             return response()->json(['error' => $e->getMessage()], 400);
        }
    }

    public function hardDelete($id)
    {
        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_DROPBOX) {
            return response()->json(['error' => 'Provider not supported'], 400);
        }

        try {
            $token = $this->getValidToken();

            $response = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/permanently_delete', [
                    'path' => $id
                ]);

            if (!$response->successful()) {
                throw new \Exception($response->body());
            }

            return response()->json(['message' => 'Permanently deleted']);

        } catch (\Exception $e) {
             return response()->json(['error' => $e->getMessage()], 400);
        }
    }

    private function formatDate($dateString)
    {
        if (!$dateString) return null;
        try {
            $date = new \DateTime($dateString);
            return $date->format('M j, Y');
        } catch (\Exception $e) {
            return $dateString;
        }
    }
}

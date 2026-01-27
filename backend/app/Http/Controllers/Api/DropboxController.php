<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\DropboxIntegration;
use App\Models\Tenant\MediaStorageSetting;
use App\Services\TenantStorageResolver;
use App\Models\Company as MasterCompany;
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
            'scope' => 'account_info.read files.content.write files.content.read files.metadata.read files.metadata.write',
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
            ->post('https://api.dropboxapi.com/2/users/get_current_account', null);

        if (!$accountInfo->successful()) {
            return response()->json([
                'message' => 'Failed to fetch account info from Dropbox',
                'status' => $accountInfo->status(),
                'body' => $accountInfo->body(),
                'details' => $accountInfo->json()
            ], 400);
        }

        $user = $accountInfo->json();

        if (!$user) {
             return response()->json(['message' => 'Failed to parse account info'], 400);
        }

        // Force delete any existing integrations for this user to ensure clean state
        DropboxIntegration::on('tenant')->where('user_id', $employeeId)->forceDelete();

        // Save Integration
        DropboxIntegration::on('tenant')->create([
            'user_id' => $employeeId,
            'dropbox_user_id' => $user['account_id'],
            'access_token'    => $data['access_token'],
            'refresh_token'   => $data['refresh_token'] ?? null,
            'token_expires_at'=> isset($data['expires_in']) ? now()->addSeconds($data['expires_in']) : null,
            'account_email'   => $user['email'],
            'account_name'    => $user['name']['display_name'],
            'root_path'       => '', // default root
        ]);

        // Update MediaStorageSetting
        MediaStorageSetting::on('tenant')->updateOrCreate(
            ['user_id' => $employeeId],
            [
                'provider' => MediaStorageSetting::PROVIDER_DROPBOX,
                'status'   => 'connected',
                'connected_at' => now(),
            ]
        );

        $reseller_url = config('app.frontend_url');
        return redirect($reseller_url . "/$tenantIdentifier/media-storage/dropbox/home");
    }

    public function listFiles(Request $request)
    {
        $lang = $request->input('lang', 'en');
        $path = $request->input('folder', ''); // Dropbox root is empty string
        
        // Decode path
        if ($path === 'root') {
             $path = '';
        } else {
             $decoded = $this->decodePath($path);
             $path = $decoded !== null ? $decoded : $path;

             if ($path && !str_starts_with($path, '/') && !str_starts_with($path, 'id:')) {
                  $path = '/' . $path;
             }
        }

        $cursor = $request->input('cursor') ?? $request->input('pageToken');
        $pageSize = (int)$request->input('per_page', 50);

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
                        'limit' => $pageSize,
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
                        'date_formatted' => date('M j, Y', strtotime($entry['server_modified'])),
                        'path' => $entry['path_display'],
                        'fromType' => 'DROPBOX',
                    ];
                }
            }
            
            // $pageSize is already defined above


            return response()->json([
                'data'           => $formatted,
                'per_page'       => $pageSize,
                'current_page'   => 1, // Dropbox uses cursors
                'current_folder' => $path,
                'nextPageToken'  => $data['has_more'] ? ($data['cursor'] ?? null) : null,
                'total'          => $data['has_more'] ? 1000 : count($formatted), 
                'meta' => [
                    'nextPageToken' => $data['has_more'] ? ($data['cursor'] ?? null) : null,
                    'has_more'      => $data['has_more']
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 403);
        }
    }

    public function listFolders(Request $request)
    {
        $folderParam = $request->input('folder', '');
        
        // Decode the path if it's encoded (Base64)
        // If it's 'root', treat as empty string.
        if ($folderParam === 'root') {
             $path = '';
        } else {
             // Try to decode. If it fails or looks like a normal path, use it as is (backward compat)
             $docoded = $this->decodePath($folderParam);
             $path = $docoded !== null ? $docoded : $folderParam;

             // Normalize slashes if it was a raw path
             if ($path && !str_starts_with($path, '/') && !str_starts_with($path, 'id:')) {
                  $path = '/' . $path;
             }
        }

        try {
            $token = $this->getValidToken();

            // Resolve ID if the user provided a raw Dropbox ID (rare now with encoding, but good to keep)
            // But with our new encoding, the "ID" is just the Base64 path, so no extra API call needed!
            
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
                        // Encode the path to be URL-safe for the frontend ID
                        'id' => $this->encodePath($entry['path_display']), 
                        'name' => $entry['name'],
                        'path' =>  $this->encodePath($entry['path_display']),
                    ];
                }
            }

            return response()->json([
                'folders' => $folders,
                // Return the encoded string as current_folder so usage matches
                'current_folder' => $path === '' ? 'root' : $this->encodePath($path),
                'breadcrumbs' => $this->buildBreadcrumbs($path),
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 403);
        }
    }

    private function buildBreadcrumbs($path)
    {
        if (!$path || $path === '/' || $path === 'root') {
            return [['id' => 'root', 'name' => 'Dropbox']];
        }

        $parts = array_filter(explode('/', $path));
        $breadcrumbs = [['id' => 'root', 'name' => 'Dropbox']];
        $currentPath = '';

        foreach ($parts as $part) {
            $currentPath .= '/' . $part;
            $breadcrumbs[] = [
                'id' => $this->encodePath($currentPath), // Encode breadcrumb link too!
                'name' => $part,
            ];
        }

        return $breadcrumbs;
    }

    private function encodePath($path)
    {
        if (!$path) return '';
        // URL-safe Base64: + -> -, / -> _, remove =
        return rtrim(strtr(base64_encode($path), '+/', '-_'), '=');
    }

    private function decodePath($encoded)
    {
        if (!$encoded || $encoded === 'root') return '';
        // Add padding back if needed
        $decoded = base64_decode(strtr($encoded, '-_', '+/'), true);
        
        // Strict check: Must be valid Base64 AND produce valid UTF-8 string
        if ($decoded === false) return null; 
        
        if (!mb_check_encoding($decoded, 'UTF-8')) {
            return null; // Decoded to binary garbage, so it wasn't a valid encoded path
        }

        return $decoded;
    }

    private function getValidToken()
    {
        $integration = DropboxIntegration::on('tenant')->where('user_id', auth()->id())->firstOrFail();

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

                $decoded = $this->decodePath($id);
                $path = $decoded !== null ? $decoded : $id;

                $response = Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/delete_v2', [
                        'path' => $path,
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
            $search = $request->input('search');
            $perPage = (int) $request->input('per_page', 50);
            
            // Accept cursor from frontend. Frontend might send 'cursor' or 'nextPageToken'.
            // Based on listFiles, standard seems to be 'cursor'.
            // If frontend sends page=N, we are ignoring it generally for Dropbox.
            $initialCursor = $request->input('cursor') ?? $request->input('pageToken'); 

            $formatted = [];
            $hasMore = false;
            $cursor = null;

            if ($search) {
                // Use search_v2 if query is present
                $response = Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/search_v2', [
                        'query' => $search,
                        'options' => [
                            'file_status' => 'deleted', // Only deleted
                            'filename_only' => true,
                            'max_results' => $perPage
                        ]
                    ]);

                if (!$response->successful()) {
                    throw new \Exception($response->body());
                }

                $data = $response->json();
                $hasMore = $data['has_more'] ?? false;
                
                foreach ($data['matches'] as $match) {
                    $meta = $match['metadata']['metadata'] ?? $match['metadata'];
                    if (!isset($meta['name'])) continue;
                    $formatted[] = $this->formatTrashItem($meta);
                }

            } else {
                // Fallback: List ALL items recursively to find deleted ones.
                // Scan Loop: Dropbox returns mixed active/deleted. We want only deleted.
                // If we just fetch 200, we might get 200 active files and 0 deleted.
                // So we loop until we have enough deleted items or run out of files.

                $collectedTrash = [];
                $loopLimit = 10; // Safety break (e.g. max 2000 items scanned)
                $loops = 0;
                $currentCursor = $initialCursor; 
                
                $hasMoreDropbox = true;
                
                // If we are starting with a cursor, hasMore is effectively true (implied) unless API says no later
                // But loop condition needs initial true.
                
                while (count($collectedTrash) < $perPage && $hasMoreDropbox && $loops < $loopLimit) {
                    $loops++;
                    
                    if ($currentCursor) {
                        $response = Http::withToken($token)
                            ->post('https://api.dropboxapi.com/2/files/list_folder/continue', [
                                'cursor' => $currentCursor
                            ]);
                    } else {
                        $response = Http::withToken($token)
                             ->post('https://api.dropboxapi.com/2/files/list_folder', [
                                'path' => '', // Root
                                'recursive' => true,
                                'include_deleted' => true,
                                'limit' => 200
                            ]);
                    }

                    if (!$response->successful()) {
                         throw new \Exception($response->body());
                    }

                    $rData = $response->json();
                    $currentCursor = $rData['cursor']; // Update cursor for next loop/request
                    $hasMoreDropbox = $rData['has_more'];

                    foreach ($rData['entries'] as $entry) {
                        if (($entry['.tag'] ?? '') === 'deleted') {
                            $collectedTrash[] = $this->formatTrashItem($entry);
                            if (count($collectedTrash) >= $perPage) break;
                        }
                    }
                    
                    // Break if we run out of items from Dropbox
                    if (!$hasMoreDropbox) {
                        break;
                    }
                }
                
                $formatted = array_slice($collectedTrash, 0, $perPage);
                $hasMore = $hasMoreDropbox; 
                $cursor = $currentCursor;
            }

            return response()->json([
                'data' => $formatted,
                'nextPageToken' => $hasMore ? $cursor : null,
                'meta' => [
                    'per_page' => $perPage,
                    'has_more' => $hasMore,
                    'nextPageToken' => $hasMore ? $cursor : null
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

    private function formatTrashItem($meta)
    {
        $pathDisplay = $meta['path_display'] ?? $meta['path_lower'] ?? $meta['name'];
        // Dropbox deleted items metadata usually has 'size' for files, but not for folders.
        // If it's a folder, size is null/undefined.
        
        $isFolder = ($meta['.tag'] ?? '') === 'folder';
        $size = $meta['size'] ?? 0;
        
        return [
            'id' => $this->encodePath($pathDisplay), 
            'name' => $meta['name'],
            'mimetype' => isset($meta['name']) ? pathinfo($meta['name'], PATHINFO_EXTENSION) : 'unknown',
            'size' => $size,
            'size_formatted' => $isFolder ? '-' : $this->formatFileSize($size),
            'timestamp' => $meta['server_modified'] ?? null,
            'date_formatted' => $this->formatDate($meta['server_modified'] ?? null),
            'path' => $meta['path_display'] ?? '',
            'fromType' => 'DROPBOX',
            'is_folder' => $isFolder, 
            'is_deleted' => true
        ];
    }

    public function restore($id)
    {
        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_DROPBOX) {
            return response()->json(['message' => 'Not supported'], 422);
        }

        try {
            $token = $this->getValidToken();
            
            $decoded = $this->decodePath($id);
            $path = $decoded !== null ? $decoded : $id;

            // 1. Get revisions to find the latest valid one
            // Note: This fails for folders with 'path/not_file'
            $revResponse = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/list_revisions', [
                    'path' => $path,
                    'limit' => 1
                ]);

            if (!$revResponse->successful()) {
                $errorBody = $revResponse->json();
                // Check if error is specifically about it being a folder (path/not_file)
                if (isset($errorBody['error']['.tag']) && $errorBody['error']['.tag'] === 'path' && 
                    isset($errorBody['error']['path']['.tag']) && $errorBody['error']['path']['.tag'] === 'not_file') {
                    
                    // It's a folder. Folders don't have revisions in list_revisions.
                    // STRATEGY: 
                    // 1. Re-create the folder.
                    // 2. List deleted files inside it (recursive check via list_folder inc_deleted=true).
                    // 3. Restore each deleted file found.

                    // Step 1: Create
                    $createRes = Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/create_folder_v2', [
                        'path' => $path,
                        'autorename' => false 
                    ]);
                    
                    // 409 means it might already exist (which is fine, we continue to restore contents)
                    if (!$createRes->successful() && $createRes->status() !== 409) {
                        throw new \Exception('Could not restore (re-create) folder: ' . $createRes->body());
                    }

                    // Step 2: List deleted contents
                    // We look into the folder we just ensured exists. 
                    // include_deleted = true will show us the old deleted files.
                    // We use pagination to ensure we get ALL files, not just the first 100.
                    
                    $allEntries = [];
                    $hasMore = true;
                    $cursor = null;
                    
                    while ($hasMore) {
                        if ($cursor) {
                            $listRes = Http::withToken($token)
                                ->post('https://api.dropboxapi.com/2/files/list_folder/continue', [
                                    'cursor' => $cursor
                                ]);
                        } else {
                            $listRes = Http::withToken($token)
                                ->post('https://api.dropboxapi.com/2/files/list_folder', [
                                    'path' => $path,
                                    'recursive' => true,
                                    'include_deleted' => true,
                                    'limit' => 200 // Higher efficiency per request
                                ]);
                        }

                        if (!$listRes->successful()) {
                            // If listing fails mid-way, we stop but return what we managed so far?
                            // Or throw? throwing is safer to indicate partial failure.
                            throw new \Exception('Failed to list deleted contents: ' . $listRes->body());
                        }

                        $data = $listRes->json();
                        $currentEntries = $data['entries'];
                        $allEntries = array_merge($allEntries, $currentEntries);
                        
                        $hasMore = $data['has_more'];
                        $cursor = $data['cursor'] ?? null;
                    }

                    $restoredCount = 0;

                    foreach ($allEntries as $entry) {
                        if (($entry['.tag'] ?? '') === 'deleted') {
                            $itemPath = $entry['path_display'] ?? $entry['path_lower'];
                            
                            try {
                                $this->restoreFileDirectly($token, $itemPath);
                                $restoredCount++;
                            } catch (\Exception $e) {
                                \Illuminate\Support\Facades\Log::warning("Failed to nested restore $itemPath: " . $e->getMessage());
                            }
                        }
                    }
                    
                    return response()->json(['message' => "Folder restored with $restoredCount items recovered."]);
                }
                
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
                    'path' => $path,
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

    private function restoreFileDirectly($token, $path)
    {
         // 1. Get revisions
         $revRes = Http::withToken($token)
             ->post('https://api.dropboxapi.com/2/files/list_revisions', [
                 'path' => $path,
                 'limit' => 1
             ]);

         if ($revRes->successful()) {
            $e = $revRes->json()['entries'][0] ?? null;
            if ($e) {
                // Restore using latest rev found (which should be the one before deletion)
                Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/restore', [
                    'path' => $path,
                    'rev' => $e['rev']
                ]);
            } else {
                // If no revisions, maybe it is a FOLDER?
                // If it's a folder, we just create it.
                 Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/create_folder_v2', [
                        'path' => $path,
                        'autorename' => false 
                    ]);
            }
         } else {
             // If list_revisions FAILED, it's likely a folder (path/not_file error)
             // We should try to create it as a folder.
             $errorBody = $revRes->json();
             if (isset($errorBody['error']['.tag']) && $errorBody['error']['.tag'] === 'path' && 
                isset($errorBody['error']['path']['.tag']) && $errorBody['error']['path']['.tag'] === 'not_file') {
                 
                 Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/create_folder_v2', [
                        'path' => $path,
                        'autorename' => false 
                    ]);
             }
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

            $decoded = $this->decodePath($id);
            $path = $decoded !== null ? $decoded : $id;

            $response = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/permanently_delete', [
                    'path' => $path
                ]);

            if (!$response->successful()) {
                throw new \Exception($response->body());
            }

            return response()->json(['message' => 'Permanently deleted']);

        } catch (\Exception $e) {
             return response()->json(['error' => $e->getMessage()], 400);
        }
    }

    public function chunkUpload(Request $request)
    {
        $request->validate([
            "chunk"        => "required|file",
            "file_name"    => "required|string",
            "chunk_index"  => "required|integer",
            "total_chunks" => "required|integer",
            "total_size"   => "required|integer",
            "parent_id"    => "nullable|string",
        ]);

        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_DROPBOX) {
            return response()->json(['error' => 'Provider not supported'], 400);
        }

        try {
            $token = $this->getValidToken();

            $chunk       = $request->file("chunk");
            $fileName    = $request->file_name;
            $chunkIndex  = (int)$request->chunk_index;
            $totalChunks = (int)$request->total_chunks;
            $totalSize   = (int)$request->total_size;
            
            $inputParentId = $request->parent_id ?: "";
            $decodedParent = $this->decodePath($inputParentId);
            $parentId      = $decodedParent !== null ? $decodedParent : $inputParentId;

            if ($parentId === 'root') $parentId = "";

            $sessionKey = "dropbox_chunk_session_" . md5($fileName . $parentId . auth()->id());
            $content = file_get_contents($chunk->getRealPath());
            $chunkSize = strlen($content);

            // --- Optimization: Single Chunk Upload ---
            if ($totalChunks === 1) {
                $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $token,
                    'Content-Type' => 'application/octet-stream',
                    'Dropbox-API-Arg' => json_encode([
                        'path' => '/' . ltrim($this->resolveDropboxPath($token, $parentId) . '/' . $fileName, '/'),
                        'mode' => 'add',
                        'autorename' => true,
                        'mute' => false
                    ])
                ])->withBody($content, 'application/octet-stream')
                ->post('https://content.dropboxapi.com/2/files/upload');

                if (!$response->successful()) {
                     throw new \Exception('Upload failed: ' . $response->body());
                }

                $data = $response->json();
                return response()->json([
                    'message' => 'Upload complete',
                    'file' => [
                        'id' => $data['path_display'], // or id
                        'name' => $data['name'],
                        'size' => $data['size'],
                        'mimetype' => pathinfo($data['name'], PATHINFO_EXTENSION),
                        'timestamp' => $data['server_modified']
                    ]
                ]);
            }

            // --- Step 1: Start Session ---
            if ($chunkIndex === 0) {
                $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $token,
                    'Content-Type' => 'application/octet-stream',
                    'Dropbox-API-Arg' => json_encode(['close' => false])
                ])->withBody($content, 'application/octet-stream')
                ->post('https://content.dropboxapi.com/2/files/upload_session/start');

                if (!$response->successful()) {
                    throw new \Exception('Failed to start upload session: ' . $response->body());
                }

                $data = $response->json();
                $sessionId = $data['session_id'];

                cache()->put($sessionKey, [
                    'session_id' => $sessionId,
                    'offset' => $chunkSize
                ], 3600);

                return response()->json([
                    'message' => 'Chunk 0 uploaded',
                    'progress' => round(($chunkSize / $totalSize) * 100)
                ]);
            }

            // --- Step 2: Append/Finish ---
            $session = cache()->get($sessionKey);
            if (!$session) {
                return response()->json(['error' => 'Session expired or not found'], 400);
            }

            $sessionId = $session['session_id'];
            $offset = $session['offset'];

            // Append if not last chunk
            if ($chunkIndex < $totalChunks - 1) {
                $cursor = [
                    'session_id' => $sessionId,
                    'offset' => $offset
                ];

                $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $token,
                    'Content-Type' => 'application/octet-stream',
                    'Dropbox-API-Arg' => json_encode([
                        'cursor' => $cursor,
                        'close' => false
                    ])
                ])->withBody($content, 'application/octet-stream')
                ->post('https://content.dropboxapi.com/2/files/upload_session/append_v2');

                if (!$response->successful()) {
                    throw new \Exception('Failed to append chunk: ' . $response->body());
                }

                cache()->put($sessionKey, [
                    'session_id' => $sessionId,
                    'offset' => $offset + $chunkSize
                ], 3600);

                return response()->json([
                    'message' => "Chunk $chunkIndex uploaded",
                    'progress' => round((($offset + $chunkSize) / $totalSize) * 100)
                ]);
            }

            // --- Step 3: Finish (Last Chunk) ---
            $cursor = [
                'session_id' => $sessionId,
                'offset' => $offset
            ];
            
            $commit = [
                'path' => '/' . ltrim($this->resolveDropboxPath($token, $parentId) . '/' . $fileName, '/'),
                'mode' => 'add',
                'autorename' => true,
                'mute' => false
            ];

            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $token,
                'Content-Type' => 'application/octet-stream',
                'Dropbox-API-Arg' => json_encode([
                    'cursor' => $cursor,
                    'commit' => $commit
                ])
            ])->withBody($content, 'application/octet-stream')
            ->post('https://content.dropboxapi.com/2/files/upload_session/finish');

            if (!$response->successful()) {
                throw new \Exception('Failed to finish upload: ' . $response->body());
            }

            $data = $response->json();
            cache()->forget($sessionKey);

            return response()->json([
                'message' => 'File upload complete',
                'file' => [
                    'id' => $data['path_display'],
                    'name' => $data['name'],
                    'size' => $data['size'],
                    'mimetype' => pathinfo($data['name'], PATHINFO_EXTENSION),
                    'timestamp' => $data['server_modified']
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 403);
        }
    }

    public function setProvider(Request $request)
    {
        $request->validate(['provider' => "required|in:GOOGLE_DRIVE,FILESENTRY,DROPBOX,NONE"]);

        $s = MediaStorageSetting::where('user_id', auth()->id())->first() ?? new MediaStorageSetting();
        $s->provider = $request->provider;
        $s->status   = 'disconnected';

        // auto-connect flag if config exists
        if ($request->provider === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE && GoogleDriveIntegration::where('user_id', auth()->id())->first()) {
            $s->status = 'connected';
            $s->connected_at = now();
        }

        if ($request->provider === MediaStorageSetting::PROVIDER_FILESENTRY && \App\Models\Tenant\Filesentry::where('user_id', auth()->id())->first()) {
            $s->status = 'connected';
            $s->connected_at = now();
        }

        if ($request->provider === MediaStorageSetting::PROVIDER_DROPBOX && DropboxIntegration::where('user_id', auth()->id())->first()) {
            $s->status = 'connected';
            $s->connected_at = now();
        }

        if ($request->provider === 'NONE') {
            $s->disconnected_at = now();
        }

        $s->save();

        return response()->json([
            'message' => 'Provider set',
            'status'  => $this->resolver->status()
        ]);
    }

    public function createFolder(Request $request)
    {
        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_DROPBOX) {
            return response()->json(['error' => 'Provider not supported'], 400);
        }

        $request->validate([
            'name' => 'required|string',
            'parent_id' => 'nullable|string',
        ]);

        try {
            $token = $this->getValidToken();
            $pathInput = $request->input('parent_id', '');
            
            $decodedPath = $this->decodePath($pathInput);
            $path = $decodedPath !== null ? $decodedPath : $pathInput;

            if ($path === 'root') $path = '';
            
            // Ensure absolute path for parent if not empty
            if ($path && !str_starts_with($path, '/') && !str_starts_with($path, 'id:')) {
                $path = '/' . $path;
            }
            
            $fullPath = $path . '/' . trim($request->name);

            $response = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/create_folder_v2', [
                    'path' => $fullPath,
                    'autorename' => true
                ]);

            if (!$response->successful()) {
                throw new \Exception($response->body());
            }

            $data = $response->json();
            
            return response()->json([
                'message' => 'Folder created',
                'id' => $data['metadata']['path_display'],
                'name' => $data['metadata']['name']
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 403);
        }
    }

    public function rename(Request $request, $id)
    {
        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_DROPBOX) {
            return response()->json(['error' => 'Provider not supported'], 400);
        }

        $request->validate([
            'name' => 'required|string',
        ]);

        try {
            $token = $this->getValidToken();
            
            $decoded = $this->decodePath($id);
            $oldPath = $decoded !== null ? $decoded : $id;
            
            // If ID is provided, we must get the current path to know the parent folder
            if (str_starts_with($oldPath, 'id:')) {
                 $metaRes = Http::withHeaders(['Authorization' => 'Bearer ' . $token])
                    ->post('https://api.dropboxapi.com/2/files/get_metadata', ['path' => $oldPath]);
                 
                 if ($metaRes->successful()) {
                     $oldPath = $metaRes->json()['path_display'];
                 }
            }

            // Ensure absolute path
            if (!str_starts_with($oldPath, '/') && !str_starts_with($oldPath, 'id:')) {
                $oldPath = '/' . $oldPath;
            }

            $parts = explode('/', $oldPath);
            array_pop($parts);
            $newPath = implode('/', $parts) . '/' . trim($request->name);

            $response = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/move_v2', [
                    'from_path' => $oldPath,
                    'to_path' => $newPath,
                    'autorename' => true
                ]);

            if (!$response->successful()) {
                throw new \Exception($response->body());
            }

            $data = $response->json();

            return response()->json([
                'message' => 'Renamed successfully',
                'name' => $data['metadata']['name']
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 403);
        }
    }

    public function upload(Request $request)
    {
        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_DROPBOX) {
            return response()->json(['error' => 'Provider not supported'], 400);
        }

        $request->validate([
            'file.*' => 'required|file',
            'file'   => 'required',
            'parent_id' => 'nullable|string',
        ]);

        try {
            $token = $this->getValidToken();
            $parentIdInput = $request->input('parent_id', '');
            
            $decodedParent = $this->decodePath($parentIdInput);
            $parentId = $decodedParent !== null ? $decodedParent : $parentIdInput;
            
            if ($parentId === 'root') $parentId = '';

            // Ensure absolute path for parent if not empty
            if ($parentId && !str_starts_with($parentId, '/') && !str_starts_with($parentId, 'id:')) {
                $parentId = '/' . $parentId;
            }

            $files = $request->file('file');
            $uploadedList = [];

            foreach ($files as $file) {
                 $path = $parentId . '/' . $file->getClientOriginalName();
                 
                 // Dropbox Upload API (up to 150MB)
                 // content.dropboxapi.com/2/files/upload
                 
                 $content = file_get_contents($file->getRealPath());
                 
                 $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $token,
                    'Dropbox-API-Arg' => json_encode([
                        'path' => $path,
                        'mode' => 'add',
                        'autorename' => true,
                        'mute' => false,
                        'strict_conflict' => false
                    ]),
                    'Content-Type' => 'application/octet-stream'
                 ])->withBody($content, 'application/octet-stream')
                 ->post('https://content.dropboxapi.com/2/files/upload');

                 if (!$response->successful()) {
                     throw new \Exception('Upload failed: ' . $response->body());
                 }

                 $data = $response->json();
                 
                 $uploadedList[] = [
                     'id' => $data['path_display'],
                     'name' => $data['name'],
                     'size' => $data['size'],
                     'mimetype' => pathinfo($data['name'], PATHINFO_EXTENSION), // Approximation
                     'timestamp' => $data['server_modified']
                 ];
            }

            return response()->json([
                'message' => 'Uploaded',
                'files' => $uploadedList
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 403);
        }
    }

    public function downloadFile(Request $request, $path)
    {
        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_DROPBOX) {
            return response()->json(['error' => 'Provider not supported'], 400);
        }

        try {
            $token = $this->getValidToken();
            
            $decoded = $this->decodePath($path);
            $realPath = $decoded !== null ? $decoded : $path;

            // Get temporary link
            $response = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/get_temporary_link', [
                    'path' => $realPath
                ]);

            if (!$response->successful()) {
                throw new \Exception($response->body());
            }

            $data = $response->json();
            
            return response()->json([
                'link' => $data['link'],
                'metadata' => $data['metadata']
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 403);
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
    /**
     * Resolve Dropbox Folder ID to Path Display.
     * Use this because files/upload requires a path, not an ID in the path string (usually).
     */
    private function resolveDropboxPath($token, $parentId)
    {
        if (empty($parentId)) return '';
        
        // If it starts with 'id:', we need to fetch the path
        if (str_starts_with($parentId, 'id:')) {
            try {
                $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $token
                ])->post('https://api.dropboxapi.com/2/files/get_metadata', [
                    'path' => $parentId
                ]);

                if ($response->successful()) {
                    return $response->json()['path_display'] ?? $parentId;
                }
            } catch (\Exception $e) {
                // heuristic fallback
                return $parentId;
            }
        }
        
        return $parentId;
    }
}

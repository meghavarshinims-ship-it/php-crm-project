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
use App\Models\Reseller;
use App\Models\Tenant\Integration;


class DropboxController extends Controller
{
    public function __construct(private TenantStorageResolver $resolver) {}

    public function connect(Request $request)
    {
        $userId = auth()->id();
        $integration = DropboxIntegration::on('tenant')
            ->where('user_id', $userId)
            ->first();

        if ($integration) {
            return response()->json(['status' => 'connected']);
        }

        return $this->getAuthUrl($request);
    }

    public function getAuthUrl(Request $request)
    {
        $tenantId = $request->header('X-Tenant') ?: $request->input('tenant_id');
        $employeeId = auth()->id();

        $from = $request->query('from', 'media-storage');
        $state = base64_encode(json_encode([
            'tenant_id' => $tenantId,
            'employee_id' => $employeeId,
            'from' => $from,
        ]));

        $url = "https://www.dropbox.com/oauth2/authorize?" . http_build_query([
            'client_id' => config('services.dropbox.client_id'),
            'response_type' => 'code',
            'redirect_uri' => config('services.dropbox.redirect_uri'),
            'state' => $state,
            'token_access_type' => 'offline', // For refresh token
            'scope' => 'account_info.read files.content.write files.content.read files.metadata.read files.metadata.write sharing.read sharing.write',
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

          $company = MasterCompany::where('identifier', $tenantIdentifier)->first();
            $reseller_url = config('app.frontend_url');
            if(!empty($company->reseller_id)){
                $is_reseller_chk = Reseller::where('id', $company->reseller_id)->first();
                if(!empty($is_reseller_chk->reseller_url)){ 
                    $reseller_url=$is_reseller_chk->reseller_url;
                }
            }
            $from = $stateData['from'] ?? 'media-storage';
  
  
            $reseller_url = rtrim($reseller_url, '/');
            if ($from === 'integrations') {
                $url = $reseller_url . '/' . $tenantIdentifier . '/integrations?status=success&provider=dropbox';
            } else {
                $url = $reseller_url . '/' . $tenantIdentifier . '/media-storage/dropbox/home';
            }
            return redirect($url);
           
    }

    public function listFiles(Request $request)
    {
        $lang = $request->input('lang', 'en');
        $path = $request->input('folder', ''); // Dropbox root is empty string
        $search = trim($request->input('search', ''));
        $sortBy = $request->input('sort_by', 'name'); 
        $sortDirection = strtolower($request->input('sort_direction', 'asc'));
        
        $sortBy = $request->input('sort_by', 'name'); 
        $sortDirection = strtolower($request->input('sort_direction', 'asc'));
        
        // Pass raw folder param to fetchFromDropbox (handles decoding)
        $path = $request->input('folder', '');

        $cursor = $request->input('cursor') ?? $request->input('pageToken');
        $pageSize = (int)$request->input('per_page', 50);

        // Check if cursor is a custom page token
        $cursorPage = 1;
        if ($cursor) {
            $decoded = json_decode(base64_decode($cursor), true);
            if (is_array($decoded) && isset($decoded['page'])) {
                 $cursorPage = (int)$decoded['page'];
            }
        }

        try {
            $token = $this->getValidToken();

            // Unified Fetch
            $allItems = $this->fetchFromDropbox($token, $path, $search);

            $formatted = [];
            foreach ($allItems as $entry) {
                if (($entry['.tag'] ?? '') === 'file') {
                    $formatted[] = [    
                        'id' => $this->encodePath($entry['id']),
                        'name' => DynamicTranslator::auto_translate($entry['name'],$lang) ?? null,
                        'mimetype' => pathinfo($entry['name'], PATHINFO_EXTENSION),
                        'size' => $entry['size'],
                        'size_formatted' => $this->formatFileSize($entry['size']),
                        'timestamp' => $entry['server_modified'] ?? null,
                        'date_formatted' => isset($entry['server_modified']) ? date('M j, Y', strtotime($entry['server_modified'])) : '-',
                        'path' => $this->encodePath($entry['path_display']),
                        'thumbnailLink' => $this->generateSignedUrl('api.dropbox.thumbnail', $entry['path_display']),
                        'webViewLink' => $this->generateSignedUrl('api.dropbox.share', $entry['path_display']),
                        'fromType' => 'DROPBOX',
                    ];
                }
            }

            // Sort
            $this->applySorting($formatted, $sortBy, $sortDirection);

            // Paginate
            $page = $cursorPage > 1 ? $cursorPage : (int)$request->input('page', 1);
            $offset = ($page - 1) * $pageSize;
            $paginated = array_slice($formatted, $offset, $pageSize);
            $totalItems = count($formatted);
            $hasMore = ($offset + $pageSize) < $totalItems;
            $nextCursor = $hasMore ? base64_encode(json_encode(['page' => $page + 1])) : null;

            return response()->json([
                'data'           => $paginated,
                'per_page'       => $pageSize,
                'current_page'   => $page,
                'current_folder' => $path,
                'nextPageToken'  => $hasMore ? $nextCursor : null,
                'total'          => $totalItems, 
                'meta' => [
                    'nextPageToken' => $hasMore ? $nextCursor : null,
                    'has_more'      => $hasMore
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 400);
        }
    }

    public function listFolders(Request $request)
    {
        $lang = $request->input('lang', 'en');
        $folderParam = $request->input('folder', '');
        $search = trim($request->input('search', ''));
        $sortBy = $request->input('sort_by', 'name'); 
        $sortDirection = strtolower($request->input('sort_direction', 'asc'));

        $sortDirection = strtolower($request->input('sort_direction', 'asc'));

        // Pass raw folder param to fetchFromDropbox (it handles decoding)
        // Check for breadcrumbs separately
        $path = $folderParam;
        
        $breadcrumbPath = '';
        if ($folderParam !== 'root') {
             $d = $this->decodePath($folderParam);
             $breadcrumbPath = $d !== null ? $d : $folderParam;
             // normalize for breadcrumb parsing
              if ($breadcrumbPath && !str_starts_with($breadcrumbPath, '/') && !str_starts_with($breadcrumbPath, 'id:')) {
                   $breadcrumbPath = '/' . $breadcrumbPath;
              }
        }

        try {
            $token = $this->getValidToken();

            // Unified Fetch
            $allItems = $this->fetchFromDropbox($token, $path, $search);

            $folders = [];
            foreach ($allItems as $entry) {
                if (($entry['.tag'] ?? '') === 'folder') {
                    $folders[] = [
                        'id' => $this->encodePath($entry['id']), 
                        'name' => DynamicTranslator::auto_translate($entry['name'], $lang),
                        'path' => $this->encodePath($entry['path_display']),
                        'size' => 0
                    ];
                }
            }

            // Sort
            $this->applySorting($folders, $sortBy, $sortDirection);

            // If we are navigating by ID, we need to resolve the path for breadcrumbs
            if ($path !== 'root' && str_starts_with($this->decodePath($path) ?? '', 'id:')) {
                $metaRes = Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/get_metadata', [
                        'path' => $this->decodePath($path)
                    ]);
                if ($metaRes->successful()) {
                    $breadcrumbPath = $metaRes->json()['path_display'];
                }
            }

            return response()->json([
                'folders' => $folders,
                'current_folder' => $path === '' ? 'root' : $path,
                'breadcrumbs' => $this->buildBreadcrumbs($breadcrumbPath),
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 400);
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
        $integration = DropboxIntegration::on('tenant')->where('user_id', auth()->id())->first();

        if (!$integration) {
            throw new \Exception('Dropbox account not connected.');
        }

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
                return response()->json(['error' => $e->getMessage()], 400);
            }
        }

        return response()->json(['error' => 'Provider not supported'], 400);
    }

    public function listTrash(Request $request)
    {
        $status = $this->resolver->status();
        if ($status['provider'] !== MediaStorageSetting::PROVIDER_DROPBOX) {
            return response()->json(['data' => [], 'meta' => []]);
        }

        try {
            $token = $this->getValidToken();
            $lang = $request->input('lang', 'en');
            $search = trim($request->input('search', ''));
            $sortBy = $request->input('sort_by', 'name'); 
            $sortDirection = strtolower($request->input('sort_direction', 'asc'));
            $perPage = (int)$request->input('per_page', 50);

            // Use the unified fetch logic but force it to look at root and include deleted
            // Note: fetchFromDropbox doesn't support include_deleted yet, let's do it here
            $allItems = [];
            $maxItems = 1000;
            $cursor = null;
            $hasMore = true;
            $loopCount = 0;
            
            // Check if cursor is a custom page token
            $cursorPage = 1;
            $requestCursor = $request->input('cursor') ?? $request->input('pageToken');
            if ($requestCursor) {
                $decoded = json_decode(base64_decode($requestCursor), true);
                if (is_array($decoded) && isset($decoded['page'])) {
                     $cursorPage = (int)$decoded['page'];
                }
            }

            while ($hasMore && count($allItems) < $maxItems && $loopCount < 20) {
                $loopCount++;
                if ($cursor) {
                     $response = Http::withToken($token)->post('https://api.dropboxapi.com/2/files/list_folder/continue', ['cursor' => $cursor]);
                } else {
                     $response = Http::withToken($token)->post('https://api.dropboxapi.com/2/files/list_folder', [
                         'path' => '', // root
                         'recursive' => true, // Include all subfolders
                         'include_deleted' => true,
                         'limit' => 1000
                     ]);
                }
                
                if (!$response->successful()) break;
                
                $data = $response->json();
                foreach ($data['entries'] as $entry) {
                    if (($entry['.tag'] ?? '') === 'deleted') {
                        if ($search) {
                            if (stripos($entry['name'], $search) !== false) {
                                $allItems[] = $entry;
                            }
                        } else {
                            $allItems[] = $entry;
                        }
                    }
                    if (count($allItems) >= $maxItems) break;
                }
                
                $hasMore = $data['has_more'] ?? false;
                $cursor = $data['cursor'] ?? null;
            }


            // Format items for sorting (without fetching size from revisions yet)
            $formattedForSort = [];
            foreach ($allItems as $entry) {
                $formattedForSort[] = [
                    'name' => $entry['name'] ?? '',
                    'timestamp' => $entry['server_modified'] ?? null,
                    'size' => $entry['size'] ?? 0,
                    '_raw' => $entry // Keep raw data for later
                ];
            }

            // Sort using the existing applySorting method
            $this->applySorting($formattedForSort, $sortBy, $sortDirection);

            // Paginate sorted items
            $page = $cursorPage;
            $offset = ($page - 1) * $perPage;
            $resultRaw = array_slice($formattedForSort, $offset, $perPage);
            $total = count($formattedForSort);
            $hasMorePages = ($offset + $perPage) < $total;
            $nextCursor = $hasMorePages ? base64_encode(json_encode(['page' => $page + 1])) : null;

            // Format only the current page items with full details (including size from revisions)
            $result = [];
            foreach ($resultRaw as $item) {
                $result[] = $this->formatTrashItem($item['_raw'], $lang, $token);
            }

            return response()->json([
                'data' => $result,
                'nextPageToken' => $nextCursor,
                'meta' => [
                    'per_page' => $perPage,
                    'has_more' => $hasMorePages,
                    'current_page' => $page,
                    'nextPageToken' => $nextCursor
                ],
                'current_folder' => 'trash'
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 400);
        }
    }

    private function formatTrashItem($meta, $lang = 'en', $token = null)
    {
        $pathDisplay = $meta['path_display'] ?? $meta['path_lower'] ?? $meta['name'];
        // Dropbox deleted items metadata usually doesn't include size or timestamp
        
        $isFolder = ($meta['.tag'] ?? '') === 'folder'; // In trash, usually .tag is 'deleted'. Check if we can know it was a folder?
        // Actually .tag 'deleted' doesn't tell if it was a folder or file.
        // We might need to check revisions to know.
        
        $size = 0;
        $timestamp = null;

        // Try to fetch metadata from revisions if token is provided and it's a deleted item
        if ($token && ($meta['.tag'] ?? '') === 'deleted') {
             try {
                $revResponse = Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/list_revisions', [
                        'path' => $meta['path_lower'] ?? $meta['path_display'],
                        'limit' => 1
                    ]);
                
                if ($revResponse->successful()) {
                    $revData = $revResponse->json();
                    if (!empty($revData['entries'])) {
                        $latest = $revData['entries'][0];
                        $size = $latest['size'] ?? 0;
                        $timestamp = $latest['server_modified'] ?? null;
                        // Also, if it has a size, it was a file. If list_revisions errors as "path/not_file", it was a folder.
                        // But list_revisions usually returns empty entries for folders? No, it throws error.
                    }
                }
             } catch (\Exception $e) {
                // Ignore errors (might be folder or API limit)
                // If it was a folder, size remains 0.
             }
        } else {
             $size = $meta['size'] ?? 0;
             $timestamp = $meta['server_modified'] ?? null;
        }

        $hasValidSize = $size > 0;
        
        return [
            'id' => $this->encodePath($pathDisplay), 
            'name' => DynamicTranslator::auto_translate($meta['name'], $lang),
            'mimetype' => isset($meta['name']) ? pathinfo($meta['name'], PATHINFO_EXTENSION) : 'unknown',
            'size' => $size,
            'size_formatted' => $hasValidSize ? $this->formatFileSize($size) : '-',
            'timestamp' => $timestamp,
            // Use local date format if needed, but 'date_formatted' logic is here
            'date_formatted' => $timestamp ? date('M j, Y h:i A', strtotime($timestamp)) : '-',
            'path' => $this->encodePath($pathDisplay),
            'thumbnailLink' => $this->generateSignedUrl('api.dropbox.thumbnail', $pathDisplay),
            'webViewLink' => $this->generateSignedUrl('api.dropbox.share', $pathDisplay),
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

                    // Ensure parent exists before re-creating
                    $this->ensureParentExists($token, $path);

                    // Step 1: Create
                    $createRes = Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/create_folder_v2', [
                        'path' => $path,
                        'autorename' => false 
                    ]);
                    
                    // 409 means it might already exist (which is fine, we continue to restore contents)
                    if (!$createRes->successful() && $createRes->status() !== 409) {
                        $this->handleDropboxError($createRes, 'Folder restoration');
                    }

                    // Step 2: List deleted contents
                    // ... (rest of the logic remains same)
                    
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
                                    'limit' => 200 
                                ]);
                        }

                        if (!$listRes->successful()) {
                            throw new \Exception('Failed to list deleted contents: ' . $listRes->body());
                        }

                        $data = $listRes->json();
                        $allEntries = array_merge($allEntries, $data['entries']);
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

            // Before restoring file, ensure parent exists
            $this->ensureParentExists($token, $path);

            // 2. Restore (using helper with retry)
            $this->dropboxRestoreWithRetry($token, $path, $latestRev);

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
                $this->dropboxRestoreWithRetry($token, $path, $e['rev']);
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
            $chunk = $request->file("chunk");
            $chunkIndex  = (int)$request->chunk_index;
            $totalChunks = (int)$request->total_chunks;
            $totalSize   = (int)$request->total_size;
            $fileName    = $request->file_name;
            
            $inputParentId = $request->parent_id ?: "";
            $decodedParent = $this->decodePath($inputParentId);
            $parentId      = $decodedParent !== null ? $decodedParent : $inputParentId;

            if ($parentId === 'root') $parentId = "";

            // --- Unique Name Generation (on first chunk) ---
            if ($chunkIndex === 0) {
                $fileName = $this->generateUniqueNameForDropbox($token, $parentId, $fileName);
                
                // Store the unique filename in cache for subsequent chunks
                $fileNameCacheKey = "dropbox_upload_filename_" . md5($request->file_name . $parentId . auth()->id());
                cache()->put($fileNameCacheKey, $fileName, 3600);
            } else {
                // Retrieve the filename from cache for subsequent chunks
                $fileNameCacheKey = "dropbox_upload_filename_" . md5($request->file_name . $parentId . auth()->id());
                $cachedFileName = cache()->get($fileNameCacheKey);
                if ($cachedFileName) {
                    $fileName = $cachedFileName;
                }
            }

            $sessionKey = "dropbox_chunk_session_" . md5($request->file_name . $parentId . auth()->id());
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
                     $this->handleDropboxError($response, 'Upload');
                }

                $data = $response->json();
                
                return response()->json([
                    'message' => 'Upload complete',
                    'file' => [
                        'id' => $this->encodePath($data['id']), 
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
                    $this->handleDropboxError($response, 'Upload session start');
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
                    $this->handleDropboxError($response, 'Upload session append');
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
                $this->handleDropboxError($response, 'Upload completion');
            }

            $data = $response->json();
            cache()->forget($sessionKey);

            return response()->json([
                'message' => 'File upload complete',
                'file' => [
                    'id' => $this->encodePath($data['id']),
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
                $this->handleDropboxError($response, 'Folder creation');
            }

            $data = $response->json();
                        
            return response()->json([
                'message' => 'Folder created',
                'id' => $this->encodePath($data['metadata']['id']),
                'name' => $data['metadata']['name'],
                'path' => $this->encodePath($data['metadata']['path_display'])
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
            $parentPath = implode('/', $parts);
            
            $newName = trim($request->name);

            // Check if name is actually different (case-insensitive)
            if (strcasecmp(basename($oldPath), $newName) !== 0) {
                // Generate a unique name if it already exists in the same folder
                $newName = $this->generateUniqueNameForDropbox($token, $parentPath, $newName);
            }

            $newPath = $parentPath . '/' . $newName;

            $response = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/move_v2', [
                    'from_path' => $oldPath,
                    'to_path' => $newPath,
                    'autorename' => true
                ]);

            if (!$response->successful()) {
                $this->handleDropboxError($response, 'Rename');
            }

            $data = $response->json();

            return response()->json([
                'message' => 'Renamed successfully',
                'id' => $this->encodePath($data['metadata']['id']),
                'name' => $data['metadata']['name'],
                'path' => $this->encodePath($data['metadata']['path_display'])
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
                 $originalName = $file->getClientOriginalName();
                 $uniqueName = $this->generateUniqueNameForDropbox($token, $parentId, $originalName);
                 $path = $parentId . '/' . $uniqueName;
                 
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
                     $this->handleDropboxError($response, 'Upload');
                 }

                 $data = $response->json();
                 
                 $uploadedList[] = [
                     'id' => $this->encodePath($data['id']),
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

    public function disconnect()
    {
        Integration::where('provider', 'dropbox')
            ->where('master_id', auth()->id())
            ->where('key', 'credentials')
            ->delete();

        return response()->json(['message' => 'Disconnected successfully']);
    }

    public function viewFile($id)
    {
        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_DROPBOX) {
            return response()->json(['error' => 'Provider not supported'], 400);
        }

        try {
            $token = $this->getValidToken();
            $decoded = $this->decodePath($id);
            $path = $decoded !== null ? $decoded : $id;

            // 1. Get metadata to find name and check if it's a file
            $metaRes = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/get_metadata', [
                    'path' => $path
                ]);

            if (!$metaRes->successful()) {
                throw new \Exception('Failed to get metadata: ' . $metaRes->body());
            }

            $metadata = $metaRes->json();

            // 2. Get temporary link for direct download/view
            $linkRes = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/get_temporary_link', [
                    'path' => $path
                ]);

            if (!$linkRes->successful()) {
                throw new \Exception('Failed to get temporary link: ' . $linkRes->body());
            }

            $linkData = $linkRes->json();

            // 3. Prepare response
            return response()->json([
                'id' => $id,
                'name' => $metadata['name'],
                'mime_type' => 'application/octet-stream', 
                'thumbnail' => $this->generateSignedUrl('api.dropbox.thumbnail', $path),
                'view_url'   => $linkData['link'],
                'download_url' => $linkData['link'],
                'webViewLink' => $this->generateSignedUrl('api.dropbox.share', $path),
                'message' => 'Links generated successfully'
            ]);

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 403);
        }
    }

    public function thumbnail(Request $request)
    {
        $pathParam = $request->input('path');
        $signature = $request->input('sig');
        $userId    = $request->input('u');
        $tenantId  = $request->input('t');

        if (!$pathParam || !$signature || !$userId || !$tenantId) {
            return response()->json(['error' => 'Invalid request'], 400);
        }

        // Verify signature
        $expectedSig = hash_hmac('sha256', $pathParam . $userId . $tenantId, config('app.key'));
        if (!hash_equals($expectedSig, $signature)) {
            return response()->json(['error' => 'Invalid signature'], 403);
        }

        try {
            \Illuminate\Support\Facades\Log::info('Dropbox Thumbnail Request:', [
                'path' => $pathParam,
                'userId' => $userId,
                'tenantId' => $tenantId,
                'sig' => $signature
            ]);

            // Switch to tenant database
            $company = MasterCompany::where('identifier', $tenantId)->first();
            if (!$company) {
                \Illuminate\Support\Facades\Log::error("Tenant not found: $tenantId");
                throw new \Exception('Tenant not found');
            }

            Config::set('database.connections.tenant.database', $company->database_name);
            DB::purge('tenant');
            DB::reconnect('tenant');

            // Get token for the specific user
            $integration = DropboxIntegration::on('tenant')->where('user_id', $userId)->first();
            if (!$integration) {
                \Illuminate\Support\Facades\Log::error("Dropbox integration not found for user: $userId in tenant: $tenantId");
                throw new \Exception('Integration not found');
            }
            
            if ($integration->token_expires_at && $integration->token_expires_at->isPast()) {
                $token = $this->refreshToken($integration);
            } else {
                $token = $integration->access_token;
            }

            $decoded = $this->decodePath($pathParam);
            $path = $decoded !== null ? $decoded : $pathParam;

            if ($path && !str_starts_with($path, '/') && !str_starts_with($path, 'id:')) {
                $path = '/' . $path;
            }

            // Determine format for Dropbox API
            $ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
            $format = ($ext === 'png') ? 'png' : 'jpeg';

            $response = Http::withToken($token)
                ->withHeaders([
                    'Dropbox-API-Arg' => json_encode([
                        'path' => $path,
                        'format' => $format,
                        'size' => 'w640h480'
                    ]),
                    'Content-Type' => 'application/octet-stream',
                ])
                ->withBody('', 'application/octet-stream')
                ->post('https://content.dropboxapi.com/2/files/get_thumbnail');

            if (!$response->successful()) {
                // FALLBACK: Try to get latest revision if the path is deleted (common in Trash)
                $rev = $this->getLatestRevision($token, $path);
                if ($rev) {
                    $response = Http::withToken($token)
                        ->withHeaders([
                            'Dropbox-API-Arg' => json_encode([
                                'path' => 'rev:' . $rev, // Use revision ID with rev: prefix
                                'format' => $format,
                                'size' => 'w640h480'
                            ]),
                            'Content-Type' => 'application/octet-stream',
                        ])
                        ->withBody('', 'application/octet-stream')
                        ->post('https://content.dropboxapi.com/2/files/get_thumbnail');
                }
            }

            if (!$response->successful()) {
                \Illuminate\Support\Facades\Log::error("Dropbox API Thumbnail error for $path: " . $response->body());
                return response()->json(['error' => 'Thumbnail not available'], 404);
            }

            return response($response->body(), 200)
                ->header('Content-Type', 'image/' . $format)
                ->header('Cache-Control', 'public, max-age=86400');

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 403);
        }
    }

    public function share(Request $request, $id)
    {
        $pathParam = $id; // ID is the path from route
        $signature = $request->input('sig');
        $userId    = $request->input('u');
        $tenantId  = $request->input('t');

        if (!$pathParam || !$signature || !$userId || !$tenantId) {
            return response()->json(['error' => 'Invalid request'], 400);
        }

        // Verify signature
        $expectedSig = hash_hmac('sha256', $pathParam . $userId . $tenantId, config('app.key'));
        if (!hash_equals($expectedSig, $signature)) {
            return response()->json(['error' => 'Invalid signature'], 403);
        }

        try {
             // Switch to tenant database
             $company = MasterCompany::where('identifier', $tenantId)->first();
             if (!$company) throw new \Exception('Tenant not found');
 
             Config::set('database.connections.tenant.database', $company->database_name);
             DB::purge('tenant');
             DB::reconnect('tenant');

            // Get token for the specific user
            $integration = DropboxIntegration::on('tenant')->where('user_id', $userId)->firstOrFail();
            
            if ($integration->token_expires_at && $integration->token_expires_at->isPast()) {
                $token = $this->refreshToken($integration);
            } else {
                $token = $integration->access_token;
            }

            $decoded = $this->decodePath($pathParam);
            $path = $decoded !== null ? $decoded : $pathParam;

            if ($path && !str_starts_with($path, '/') && !str_starts_with($path, 'id:')) {
                $path = '/' . $path;
            }

            // 1. Check for existing shared links
            $listRes = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/sharing/list_shared_links', [
                    'path' => $path,
                    'direct_only' => true
                ]);

            if ($listRes->successful()) {
                $links = $listRes->json()['links'] ?? [];
                if (!empty($links)) {
                    return redirect($links[0]['url']);
                }
            }

            // 2. Try to create a permanent shared link (Requires sharing.write)
            $createRes = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/sharing/create_shared_link_with_settings', [
                    'path' => $path,
                    'settings' => [
                        'requested_visibility' => 'public'
                    ]
                ]);

            if ($createRes->successful()) {
                return redirect($createRes->json()['url']);
            }

            // 3. Handle specific errors or missing permission
            $errorData = $createRes->json();
            $tag = $errorData['error']['.tag'] ?? '';

            // If it failed because it already exists (409), try list again without direct_only
            if ($createRes->status() === 409 || $tag === 'shared_link_already_exists') {
                 $listResRec = Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/sharing/list_shared_links', [
                        'path' => $path
                    ]);
                if ($listResRec->successful()) {
                    $links = $listResRec->json()['links'] ?? [];
                    if (!empty($links)) {
                        return redirect($links[0]['url']);
                    }
                }
            }

            // 4. Final Fallback (Temporary Link) if creating failed (e.g. due to scope)
            $tempLinkRes = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/get_temporary_link', [
                    'path' => $path
                ]);

            if ($tempLinkRes->successful()) {
                \Illuminate\Support\Facades\Log::warning("Falling back to temporary link for $path. Note: sharing.write scope may be missing.");
                return redirect($tempLinkRes->json()['link']);
            }

            // 5. Trash Fallback: If it's deleted, try latest revision
            $rev = $this->getLatestRevision($token, $path);
            if ($rev) {
                $revTempRes = Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/get_temporary_link', [
                        'path' => 'rev:' . $rev
                    ]);
                
                if ($revTempRes->successful()) {
                    return redirect($revTempRes->json()['link']);
                }
            }

            throw new \Exception('Failed to generate shared or temporary link: ' . $createRes->body());

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 403);
        }
    }

    private function generateSignedUrl($routeName, $path)
    {
        $encodedPath = $this->encodePath($path);
        $userId = auth()->id();
        $tenantId = request()->header('X-Tenant') ?: request()->input('tenant_id');

        if (!$tenantId) {
             $tenantId = auth()->user()->company->identifier ?? null;
        }

        $signature = hash_hmac('sha256', $encodedPath . $userId . $tenantId, config('app.key'));

        return route($routeName, [
            'path' => $encodedPath,
            'id'   => $encodedPath, // For share route
            'u'    => $userId,
            't'    => $tenantId,
            'sig'  => $signature
        ]);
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

            $response = Http::withToken($token)
                ->withHeaders([
                    'Dropbox-API-Arg' => json_encode(['path' => $realPath]),
                    'Content-Type' => 'application/octet-stream',
                ])
                ->withBody('', 'application/octet-stream')
                ->post('https://content.dropboxapi.com/2/files/download');

            if (!$response->successful()) {
                // FALLBACK: Try to get latest revision if the path is deleted
                $rev = $this->getLatestRevision($token, $realPath);
                if ($rev) {
                    $response = Http::withToken($token)
                        ->withHeaders([
                            'Dropbox-API-Arg' => json_encode(['path' => 'rev:' . $rev]),
                            'Content-Type' => 'application/octet-stream',
                        ])
                        ->withBody('', 'application/octet-stream')
                        ->post('https://content.dropboxapi.com/2/files/download');
                }
            }

            if (!$response->successful()) {
                throw new \Exception($response->body());
            }

            $metadata = json_decode($response->header('Dropbox-API-Result'), true);
            $filename = $metadata['name'] ?? 'download';
            $mimeType = 'application/octet-stream';

            return response($response->body(), 200)
                ->header('Content-Type', $mimeType)
                ->header('Content-Disposition', 'attachment; filename="' . $filename . '"');

        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 403);
        }
    }

    private function fetchFromDropbox($token, $pathParam, $search = '')
    {
        // Internal decoding/normalization
        if ($pathParam === 'root') {
             $path = '';
        } else {
             $decoded = $this->decodePath($pathParam);
             $path = $decoded !== null ? $decoded : $pathParam;

             if ($path && !str_starts_with($path, '/') && !str_starts_with($path, 'id:')) {
                  $path = '/' . $path;
             }
        }

        $allItems = [];
        $maxItems = 1000;
        
        $hasMore = true;
        $cursor = null;
        $loopCount = 0;
        $maxLoops = 10;

        try {
            // Dropbox Search API is recursive by default and doesn't support non-recursive scoping well.
            // Since we want non-recursive search at all levels, we use list_folder for both modes
            // and filter the names in PHP if a search string is provided.
            while ($hasMore && count($allItems) < $maxItems && $loopCount < $maxLoops) {
                $loopCount++;

                if ($cursor) {
                    $response = Http::withToken($token)
                        ->post('https://api.dropboxapi.com/2/files/list_folder/continue', [
                            'cursor' => $cursor
                        ]);
                } else {
                    $response = Http::withToken($token)
                        ->post('https://api.dropboxapi.com/2/files/list_folder', [
                            'path' => $path,
                            'recursive' => false,
                            'include_deleted' => false
                        ]);
                }

                if (!$response->successful()) {
                    throw new \Exception($response->body());
                }

                $data = $response->json();
                $entries = $data['entries'] ?? [];

                foreach ($entries as $entry) {
                    if ($search) {
                        // Case-insensitive substring match for search
                        if (stripos($entry['name'], $search) !== false) {
                            $allItems[] = $entry;
                        }
                    } else {
                        $allItems[] = $entry;
                    }
                    
                    if (count($allItems) >= $maxItems) break;
                }

                $hasMore = $data['has_more'] ?? false;
                $cursor = $data['cursor'] ?? null;
            }

            return $allItems;

        } catch (\Exception $e) {
            throw $e;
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
     * Apply custom sorting to the files/folders array
     */
    private function applySorting(&$items, $sortBy, $sortDirection)
    {
        $collection = collect($items);

        $sortFunction = function ($item) use ($sortBy) {
            switch ($sortBy) {
                case 'name':
                    return strtolower($item['name']); // Case-insensitive sort

                case 'date':
                    // Timestamp might be string or null
                    return isset($item['timestamp']) ? strtotime($item['timestamp']) : 0;

                case 'size':
                    // Folders usually have 0 or '-' size formatted, but raw 'size' should be int
                    return $item['size'] ?? 0;

                default:
                    return strtolower($item['name']);
            }
        };

        // Use sortBy for ascending, sortByDesc for descending
        if ($sortDirection === 'desc') {
            $sortedCollection = $collection->sortByDesc($sortFunction);
        } else {
            $sortedCollection = $collection->sortBy($sortFunction);
        }

        $items = $sortedCollection->values()->all();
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

    /**
     * Ensure all parent folders in a path exist.
     */
    private function ensureParentExists($token, $path)
    {
        if (!$path || $path === '/' || str_starts_with($path, 'id:')) return;

        $parts = explode('/', ltrim($path, '/'));
        array_pop($parts); // Remove the item itself
        
        if (empty($parts)) return;

        $currentPath = '';
        foreach ($parts as $part) {
            $currentPath .= '/' . $part;
            
            $check = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/get_metadata', [
                    'path' => $currentPath
                ]);

            if (!$check->successful()) {
                Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/create_folder_v2', [
                        'path' => $currentPath,
                        'autorename' => false
                    ]);
            }
        }
    }

    /**
     * Restore item from Dropbox with retry logic for 'in_progress' errors.
     */
    private function dropboxRestoreWithRetry($token, $path, $rev, $maxAttempts = 3)
    {
        $attempts = 0;
        $response = null;

        while ($attempts < $maxAttempts) {
            $attempts++;
            $response = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/restore', [
                    'path' => $path,
                    'rev' => $rev
                ]);

            if ($response->successful()) {
                return $response->json();
            }

            $errorData = $response->json();
            if (isset($errorData['error']['.tag']) && $errorData['error']['.tag'] === 'in_progress') {
                if ($attempts < $maxAttempts) {
                    usleep(1000000); // Wait 1 second before retry
                    continue;
                }
            }
            
            $this->handleDropboxError($response, 'Restore');
        }
        
        return null;
    }

    /**
     * Parse Dropbox error response and throw a user-friendly exception.
     */
    private function handleDropboxError($response, $context = 'Operation')
    {
        if ($response->successful()) {
            return $response->json();
        }

        $errorData = $response->json();
        $message = $response->body();
        
        // Handle Quota Error
        if ($this->isQuotaError($errorData)) {
            throw new \Exception(DynamicTranslator::auto_translate(
                "Your Dropbox storage is full. Please clear some space or upgrade your plan.",
                request()->input('lang', 'en')
            ));
        }

        // Handle other common errors
        if (isset($errorData['error_summary'])) {
            $summary = $errorData['error_summary'];
            if (str_contains($summary, 'insufficient_quota') || str_contains($summary, 'insufficient_space')) {
                throw new \Exception(DynamicTranslator::auto_translate(
                    "Insufficient storage space on your Dropbox account.",
                    request()->input('lang', 'en')
                ));
            }
        }

        throw new \Exception("$context failed: " . $message);
    }

    private function isQuotaError($errorData)
    {
        if (!$errorData || !isset($errorData['error'])) return false;

        $tag = $errorData['error']['.tag'] ?? '';
        
        // Check for direct insufficient_quota tag
        if ($tag === 'insufficient_quota') return true;
        if ($tag === 'insufficient_space') return true;

        // Check for nested path/insufficient_quota or path/insufficient_space
        if ($tag === 'path') {
            // Some errors have 'path' -> 'insufficient_quota'
            if (isset($errorData['error']['path']['.tag']) && 
               ($errorData['error']['path']['.tag'] === 'insufficient_quota' || $errorData['error']['path']['.tag'] === 'insufficient_space')) {
                return true;
            }
            // Others (like upload) have 'reason' -> 'insufficient_space'
            if (isset($errorData['error']['reason']['.tag']) && 
               ($errorData['error']['reason']['.tag'] === 'insufficient_quota' || $errorData['error']['reason']['.tag'] === 'insufficient_space')) {
                return true;
            }
        }

        return false;
    }

    /**
     * Get the latest revision ID for a file path.
     * Useful for fetching contents/thumbnails of deleted items.
     */
    private function getLatestRevision($token, $path)
    {
        try {
            $response = Http::withToken($token)
                ->post('https://api.dropboxapi.com/2/files/list_revisions', [
                    'path' => $path,
                    'limit' => 1
                ]);

            if ($response->successful()) {
                $data = $response->json();
                $entries = $data['entries'] ?? [];
                if (!empty($entries)) {
                    return $entries[0]['rev'] ?? null;
                }
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Failed to fetch revisions for $path: " . $e->getMessage());
        }
        return null;
    }

    /**
     * Generate a unique name for Dropbox by checking if a file already exists in the same parent.
     */
    private function generateUniqueNameForDropbox($token, $parentId, $name, $isFolder = false)
    {
        if (!$isFolder) {
            $pathInfo = pathinfo($name);
            $base = $pathInfo['filename'];
            $ext = isset($pathInfo['extension']) ? ('.' . $pathInfo['extension']) : '';
        } else {
            $base = $name;
            $ext = '';
        }

        $i = 1;
        $candidate = $name;
        
        // Ensure parent path is correctly formatted for Dropbox
        $parentPath = $this->resolveDropboxPath($token, $parentId);
        if ($parentPath && !str_starts_with($parentPath, '/') && !str_starts_with($parentPath, 'id:')) {
            $parentPath = '/' . $parentPath;
        }

        while (true) {
            $fullPath = rtrim($parentPath, '/') . '/' . ltrim($candidate, '/');
            
            try {
                $response = Http::withToken($token)
                    ->post('https://api.dropboxapi.com/2/files/get_metadata', [
                        'path' => $fullPath
                    ]);

                if (!$response->successful()) {
                    // If metadata check fails (e.g., 404), the name is unique
                    return $candidate;
                }
                
                // If it exists, try next number
                $candidate = $base . " ({$i})" . $ext;
                $i++;

            } catch (\Exception $e) {
                // On any other error, assume name is unique or fallback to autorename
                return $candidate;
            }
        }
    }
}

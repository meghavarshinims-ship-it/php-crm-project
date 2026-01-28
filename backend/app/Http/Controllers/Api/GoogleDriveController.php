<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Filesentry;
use App\Models\Tenant\MediaStorageSetting;
use App\Models\Tenant\FileSentryIntegration;
use App\Models\Tenant\GoogleDriveIntegration;
use App\Models\Tenant\DropboxIntegration;
use App\Services\TenantStorageResolver;
use Google\Client as GoogleClient;
use Google\Service\Drive;
use Google\Service\Drive\DriveFile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Response;
use Illuminate\Support\Str;
use App\Helpers\DynamicTranslator;

class GoogleDriveController extends Controller
{
    public function __construct(private TenantStorageResolver $resolver) {}

    public function status()
    {
        
        return response()->json($this->resolver->status());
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

        if ($request->provider === MediaStorageSetting::PROVIDER_FILESENTRY && Filesentry::where('user_id', auth()->id())->first()) {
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


    public function disconnectProvider(Request $request)
    {
        $userId   = auth()->id();
        $provider = $request->input('provider');

        if (!$provider) {
            return response()->json(['error' => 'Provider required'], 400);
        }

        $s = MediaStorageSetting::where('user_id', $userId)->first();

        // 1. Delete integration
        if ($provider === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            GoogleDriveIntegration::where('user_id', $userId)->delete();
        } elseif ($provider === MediaStorageSetting::PROVIDER_DROPBOX) {
            DropboxIntegration::where('user_id', $userId)->delete();
        }

        // 2. Update status if this was the active provider
        if ($s && $s->provider === $provider) {
            // Find another connected provider to switch to, or set to NONE
            $newActive = 'NONE';
            
            if (GoogleDriveIntegration::where('user_id', $userId)->exists()) {
                $newActive = MediaStorageSetting::PROVIDER_GOOGLE_DRIVE;
            } elseif (DropboxIntegration::where('user_id', $userId)->exists()) {
                $newActive = MediaStorageSetting::PROVIDER_DROPBOX;
            } elseif (Filesentry::where('user_id', $userId)->exists()) {
                $newActive = MediaStorageSetting::PROVIDER_FILESENTRY;
            }

            $s->provider         = $newActive;
            $s->status           = ($newActive === 'NONE') ? 'disconnected' : 'connected';
            $s->disconnected_at  = ($newActive === 'NONE') ? now() : null;
            $s->connected_at     = ($newActive !== 'NONE') ? now() : null;
            $s->save();
        }

        return response()->json([
            'message' => 'Disconnected successfully',
            'status'  => $this->resolver->status()
        ]);
    }

public function listFolders(Request $request)
{
    $lang = $request->input('lang', 'en');
    $translate = true;
    
    $status = $this->resolver->status();
    if ($status['provider'] !== MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
        return response()->json([
            'error' => $translate ? DynamicTranslator::auto_translate('Provider not supported', $lang) : 'Provider not supported'
        ], 400);
    }

   try {
        [$client, $drive] = $this->googleClientFromTenant();

        $folderId = $request->input('folder', 'root');
        $pageSize = (int) $request->input('per_page', 50);
        $pageToken = $request->input('pageToken');
        $page = (int) $request->input('page', 1);

         $search = $request->input('search', '');
         $sortBy = $request->input('sort_by', 'name'); // name, date, size
         $sortDirection = $request->input('sort_direction', 'asc'); // asc, desc

        $query = "'{$folderId}' in parents and trashed = false and mimeType = 'application/vnd.google-apps.folder'";

        if ($search) {
            // Escape single quotes in search
            $search = str_replace("'", "\\'", $search);
            $query .= " and name contains '{$search}'";
        }

                    // Map frontend sort options to Google Drive fields
            $sortMap = [
                'name' => 'name',
                'date' => 'modifiedTime',
                'size' => 'quotaBytesUsed', // files only, folders usually ignore
            ];

            $orderBy = $sortMap[$sortBy] ?? 'name';
            $orderBy .= " $sortDirection";

            $params = [
                'q' => $query,
                'pageSize' => 50,
                'fields' => 'files(id, name, modifiedTime, webViewLink, thumbnailLink), nextPageToken',
                'orderBy' => $orderBy, // <-- add this
            ];

        if ($pageToken) $params['pageToken'] = $pageToken;

        $result = $drive->files->listFiles($params);
        $folders = iterator_to_array($result->getFiles());
        $formattedFolders = [];
        foreach ($folders as $folder) {
            $folderName = $folder->getName();
            
            $formattedFolders[] = [
                'id' => $folder->getId(),
                'name' => $translate ? DynamicTranslator::auto_translate($folderName,$lang) : $folderName,
                'timestamp' => $folder->getModifiedTime(),
                'webViewLink' => $folder->getWebViewLink(),
                'thumbnailLink' => $folder->getThumbnailLink(),
                'asset_count' => 0,
            ];
        }
        
        $breadcrumbs = $this->getFolderBreadcrumbs($drive, $folderId, $lang);
        

        return response()->json([
            'folders'        => $formattedFolders,
            'current_folder' => $folderId,
            'breadcrumbs' =>  $breadcrumbs,
        ]);
        return response()->json([
            'code' => 200,
            'message' => $translate ? DynamicTranslator::auto_translate("Folders retrieved successfully", $lang) : "Folders retrieved successfully",
            'data' => $formattedFolders,
            'meta' => [
                'breadcrumbs' => $breadcrumbs,
                'total_folders' => count($formattedFolders),
                'next_page_token' => $result->getNextPageToken(),
                'language' => $lang
            ],
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'code' => 403,
            'error' => 'google_token_invalid',
            'message' => $translate ? DynamicTranslator::auto_translate($e->getMessage(), $lang) : $e->getMessage(),
            'action' => $translate ? DynamicTranslator::auto_translate('Please reconnect your Google Drive account.', $lang) : 'Please reconnect your Google Drive account.'
        ]);
    }
}
protected function getFolderBreadcrumbs($drive, $folderId,$lang)
{
    $translate = true;
    $breadcrumbs = [];

    while ($folderId && $folderId !== 'root') {
        $folder = $drive->files->get($folderId, ['fields' => 'id, name, parents']);
        if (!$folder) break;

        array_unshift($breadcrumbs, [
            'id' => $folder->getId(),
            'name' => $translate ? DynamicTranslator::auto_translate($folder->getName(),$lang) : $folder->getName()
        ]);

        $parents = $folder->getParents();
        $folderId = $parents[0] ?? null;
    }
    
        if ($folderId== 'root') {
        array_unshift($breadcrumbs, [
            'id' => 'home',
            'name' => 'My Drive',
        ]);
    }



    return $breadcrumbs;
}

    public function listFiles(Request $request)
    {
         $lang = $request->input('lang', 'en');
        $status = $this->resolver->status();
        if ($status['provider'] !== MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            return response()->json(['error' => 'Provider not supported'], 400);
        }

        try {
            [$client, $drive] = $this->googleClientFromTenant();

            $folderId = $request->input('folder', 'root');
            $pageSize = (int) $request->input('per_page', 50);
            $pageToken = $request->input('pageToken'); // Get pageToken from request

            $search = trim($request->input('search', ''));
            $sortBy = $request->input('sort_by', 'name');        
            $sortDirection = strtolower($request->input('sort_direction', 'asc')); 

            // Query only FILES
            $query = "'{$folderId}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'";

            if ($search) {
                $search = str_replace("'", "\\'", $search);
                $query .= " and name contains '{$search}'";
            }

            // Map frontend sort options to Google Drive fields
            $sortMap = [
                'name' => 'name',
                'date' => 'modifiedTime',
                'size' => 'quotaBytesUsed',
            ];

            $orderBy = $sortMap[$sortBy] ?? 'name';
            $orderBy .= " $sortDirection";

            $params = [
                'q' => $query,
                'pageSize' => $pageSize, // Use requested page size
                'fields' => 'files(id, name, mimeType, size, modifiedTime, webViewLink, webContentLink, thumbnailLink), nextPageToken',
                'orderBy' => $orderBy
            ];

            if ($pageToken) {
                $params['pageToken'] = $pageToken;
            }

            // Fetch from Google Drive
            $response = $drive->files->listFiles($params);
            $files = iterator_to_array($response->getFiles());
            $nextPageToken = $response->getNextPageToken();

            // Format files
            $formatted = [];
            foreach ($files as $file) {
              

                $mimeType  = $file->getMimeType();
                $shortType = substr($mimeType, strpos($mimeType, '/') + 1);

                $mimeMap = [
                    // Archives
                    'x-zip-compressed' => 'zip',
                    'zip'              => 'zip',
                    'x-compressed'     => 'rar',

                    // Documents
                    'vnd.google-apps.document'                                  => 'docx',
                    'vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
                    'msword'                                                    => 'doc',
                    'plain'                                                     => 'txt',

                    // Spreadsheets
                    'vnd.google-apps.spreadsheet'                               => 'xlsx',
                    'vnd.openxmlformats-officedocument.spreadsheetml.sheet'    => 'xlsx',
                    'vnd.ms-excel'                                              => 'xls',

                    // Presentations
                    'vnd.ms-powerpoint'                                        => 'ppt',
                    'vnd.openxmlformats-officedocument.presentationml.presentation' => 'pptx',

                    // Images
                    'svg+xml'                                                   => 'svg',

                    // Video
                    'x-ms-wmv'                                                  => 'wmv',
                    'x-matroska'                                                => 'mkv',
                    'quicktime'                                                 => 'mov',

                    // Audio
                    'x-m4a'                                                     => 'm4a',
                    'mpeg'                                                      => 'mp3',
                    'vnd.dlna.adts'                                             => 'aac'
                ];

                $shortType = $mimeMap[$shortType] ?? $shortType;
                
                $formatted[] = [
                    'id' => $file->getId(),
                    'name' => DynamicTranslator::auto_translate($file->getName(),$lang),
                    'mimetype'       => $shortType,
                    'size' => $file->getSize() ? (int)$file->getSize() : 0,
                    'size_formatted' => $this->formatFileSize($file->getSize()),
                    'timestamp' => $file->getModifiedTime(),
                    'webViewLink' => $file->getWebViewLink(),
                    'webContentLink' => $file->getWebContentLink(),
                    'thumbnailLink' => $file->getThumbnailLink(),
                    'fromType'      => 'GOOGLE_DRIVE',
                ];
            }

            // Note: We cannot easily get 'total' count from Google Drive without traversing all pages.
            // We will omit 'total' or set it to null/0 if not available.
            
            return response()->json([
                'data' => $formatted,
                'nextPageToken' => $nextPageToken,
                'meta' => [
                    'per_page' => $pageSize,
                    // 'total' is unknown
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'error' => 'google_token_invalid',
                'message' => $e->getMessage(),
                'action' => 'Please reconnect your Google Drive account.'
            ], 403);
        }
    }

    /**
     * Apply custom sorting to the files array
     */
    private function applySorting(&$files, $sortBy, $sortDirection)
    {
        $collection = collect($files);

        $sortedCollection = $collection->sortBy(function ($item) use ($sortBy) {
            switch ($sortBy) {
                case 'name':
                    return $item['name'];

                case 'date':
                    return strtotime($item['timestamp']);

                case 'size':
                    // For folders, use asset_count, for files use actual size
                    return $item['is_folder'] ? ($item['asset_count'] ?? 0) : $item['size'];

                default:
                    return $item['name'];
            }
        }, SORT_REGULAR, $sortDirection === 'desc');

        $files = $sortedCollection->values()->all();
    }

    /**
     * Format file size in human readable format
     */
    private function formatFileSize($bytes)
    {
        if (!$bytes || $bytes == 0) {
            return '0 B';
        }

        $units = ['B', 'KB', 'MB', 'GB', 'TB'];
        $bytes = max($bytes, 0);
        $pow = floor(($bytes ? log($bytes) : 0) / log(1024));
        $pow = min($pow, count($units) - 1);

        $bytes /= pow(1024, $pow);

        return round($bytes, 2) . ' ' . $units[$pow];
    }

    /**
     * Format date in readable format
     */
    private function formatDate($dateString)
    {
        if (!$dateString) {
            return null;
        }

        try {
            $date = new \DateTime($dateString);
            return $date->format('M j, Y'); // e.g., "Jun 25, 2025"
        } catch (\Exception $e) {
            return $dateString;
        }
    }

    public function createFolder(Request $request)
    {
        $status = $this->resolver->status();

        if ($status['provider'] === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            // Google Drive specific implementation
            $request->validate([
                'name' => 'required|string',
                'parent_id' => 'nullable|string',
            ]);

            [$client, $drive] = $this->googleClientFromTenant();
            $parentId = $request->input('parent_id', 'root');
            $folderName = trim($request->name);

            // ✅ Check if folder already exists
            $query = sprintf(
                "name = '%s' and mimeType = 'application/vnd.google-apps.folder' and '%s' in parents and trashed = false",
                addslashes($folderName),
                $parentId
            );

            $existing = $drive->files->listFiles([
                'q' => $query,
                'fields' => 'files(id, name)',
            ]);

            // if (count($existingFolders->getFiles()) > 0) {
            //     return response()->json([
            //         'message' => 'Folder already exists',
            //         'id' => $existingFolders->getFiles()[0]->getId(),
            //         'name' => $existingFolders->getFiles()[0]->getName()
            //     ], 409); // 409 Conflict
            // }

            if (count($existing->getFiles()) > 0) {
                // generate unique name for the new folder
                $folderName = $this->generateUniqueNameForDrive($drive, $parentId, $folderName, true);
            }

            $fileMetadata = new DriveFile([
                'name' => $folderName,
                'mimeType' => 'application/vnd.google-apps.folder',
                'parents' => [$request->input('parent_id', 'root')]
            ]);

            try {
                $folder = $drive->files->create($fileMetadata);
            } catch (\Exception $e) {
                $this->handleGoogleError($e, 'Folder creation');
            }

            return response()->json([
                'message' => 'Folder created',
                'id' => $folder->id,
                'name' => $folder->name
            ]);
        }

        // Default implementation for other providers
        $request->validate([
            'name' => 'required|string',
            'parent' => 'nullable|string',
        ]);

        $disk = $this->resolver->disk();
        $parent = $request->input('parent', '');
        $path = trim($parent ? ($parent . '/' . trim($request->name, '/')) : trim($request->name, '/'), '/');

        $disk->makeDirectory($path);
        return response()->json(['message' => 'Folder created', 'path' => $path]);
    }

  public function upload(Request $request)
{
    $status = $this->resolver->status();

    /**
     * ---------------------------------------
     * GOOGLE DRIVE MULTIPLE FILE UPLOAD
     * ---------------------------------------
     */
    if ($status['provider'] === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {

        // Accept array: file[]
        $request->validate([
            'file.*' => 'required|file|max:51200',
            'file'   => 'required',
            'parent_id' => 'nullable|string',
        ]);

        [$client, $drive] = $this->googleClientFromTenant();

        $parentId = $request->input('parent_id', 'root');
        $files = $request->file('file');

        $uploadedList = [];

        foreach ($files as $file) {

            $originalName = $file->getClientOriginalName();

            // Check if same name exists
            $existsQuery = sprintf(
                "name = '%s' and '%s' in parents and trashed = false",
                addslashes($originalName),
                $parentId
            );

            $existing = $drive->files->listFiles([
                'q' => $existsQuery,
                'fields' => 'files(id, name)',
                'pageSize' => 1
            ]);

            $uploadName = $originalName;

            if (count($existing->getFiles()) > 0) {
                $uploadName = $this->generateUniqueNameForDrive($drive, $parentId, $originalName, false);
            }

            // Upload metadata
            $fileMetadata = new DriveFile([
                'name' => $uploadName,
                'parents' => [$parentId]
            ]);

            $content = file_get_contents($file->getRealPath());

            try {
                $uploadedFile = $drive->files->create($fileMetadata, [
                    'data' => $content,
                    'mimeType' => $file->getMimeType(),
                    'uploadType' => 'multipart',
                    'fields' => 'id, name, mimeType, size, webContentLink'
                ]);
            } catch (\Exception $e) {
                $this->handleGoogleError($e, 'Upload');
            }

            // Make public
            try {
                $permission = new \Google\Service\Drive\Permission([
                    'type' => 'anyone',
                    'role' => 'reader',
                ]);
                $drive->permissions->create($uploadedFile->getId(), $permission);
            } catch (\Exception $e) {
                \Log::warning('Failed to make file public', [
                    'file_id' => $uploadedFile->getId(),
                    'error' => $e->getMessage(),
                ]);
            }

            // Re-fetch the file details
            $fileInfo = $drive->files->get($uploadedFile->getId(), [
                'fields' => 'id, name, mimeType, webViewLink, webContentLink, thumbnailLink'
            ]);

            $uploadedList[] = [
                'id' => $fileInfo->id,
                'name' => $fileInfo->name,
                'url' => $fileInfo->webContentLink,
                'thumbnail' => $fileInfo->thumbnailLink,
                'view_link' => $fileInfo->webViewLink,
            ];
        }

        return response()->json([
            'message' => 'Uploaded',
            'files' => $uploadedList
        ]);
    }

    /**
     * ---------------------------------------
     * LOCAL STORAGE MULTIPLE FILE UPLOAD
     * ---------------------------------------
     */
    $request->validate([
        'file' => 'required',
        'file.*' => 'file|max:51200',
        'folder' => 'nullable|string',
    ]);

    $disk = $this->resolver->disk();
    $folder = $request->input('folder', '');

    $uploadedLocal = [];

    foreach ($request->file('file') as $file) {
        $path = $disk->putFile($folder, $file);
        $uploadedLocal[] = $path;
    }

    return response()->json([
        'message' => 'Uploaded',
        'paths' => $uploadedLocal
    ]);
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
            "mime_type"    => "nullable|string"
        ]);

        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            return response()->json([
                'error' => 'Chunk upload only supports Google Drive'
            ], 400);
        }

        [$client, $drive] = $this->googleClientFromTenant();
      //  $client->fetchAccessTokenWithAssertion(); // refresh token if needed

        $fileName    = $request->file_name;
        $chunk       = $request->file("chunk");
        $chunkIndex  = intval($request->chunk_index);
        $totalChunks = intval($request->total_chunks);
        $totalSize   = intval($request->total_size);
        $parentId    = $request->parent_id ?: "root";
        $mimeType    = $request->input('mime_type', $chunk->getMimeType());

        $sessionKey = "gd_chunk_session_" . md5($fileName . $parentId . auth()->id());

        // --- Step 1: Start session ---
        if ($chunkIndex === 0) {
            $existsQuery = sprintf(
                "name = '%s' and '%s' in parents and trashed = false",
                addslashes($fileName),
                $parentId
            );

            $existing = $drive->files->listFiles([
                'q' => $existsQuery,
                'fields' => 'files(id, name)',
                'pageSize' => 1
            ]);

            $uploadName = count($existing->getFiles()) > 0
                ? $this->generateUniqueNameForDrive($drive, $parentId, $fileName, false)
                : $fileName;

            $fileMetadata = [
                'name' => $uploadName,
                'parents' => [$parentId]
            ];

            $http = new \GuzzleHttp\Client();
            $accessToken = $client->getAccessToken()['access_token'];

            $response = $http->request('POST', 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', [
                'headers' => [
                    'Authorization' => 'Bearer ' . $accessToken,
                    'Content-Type' => 'application/json; charset=UTF-8',
                    'X-Upload-Content-Type' => $mimeType,
                    'X-Upload-Content-Length' => $totalSize,
                ],
                'json' => $fileMetadata,
            ]);

            $sessionUrl = $response->getHeader('Location')[0] ?? null;

            if (!$sessionUrl) {
                return response()->json(['error' => 'No session URL returned'], 500);
            }

            cache()->put($sessionKey, [
                "session_url" => $sessionUrl,
                "bytes_uploaded" => 0,
                "upload_name" => $uploadName
            ], 3600);

     /*   return response()->json([
            'message' => 'Resumable upload started',
            'session_url' => $sessionUrl,
            'upload_name' => $uploadName
        ]);*/
    }

    // --- Step 2: Upload chunk ---
    $session = cache()->get($sessionKey);
    if (!$session) {
        return response()->json(['error' => 'Session expired'], 400);
    }

    $sessionUrl = $session['session_url'];
    $start = $session['bytes_uploaded'];
    $chunkSize = $chunk->getSize();
    $end = $start + $chunkSize - 1;

    $http = new \GuzzleHttp\Client();
    $response = $http->request('PUT', $sessionUrl, [
        'body' => file_get_contents($chunk->getRealPath()),
        'headers' => [
            'Content-Type' => 'application/octet-stream',
            'Content-Length' => $chunkSize,
            'Content-Range' => "bytes $start-$end/$totalSize",
            'Expect' => ''
        ],
    ]);

    $status = $response->getStatusCode();

    if ($status === 308) { // intermediate chunk
        $rangeHeader = $response->getHeader('Range');
        if (!empty($rangeHeader)) {
            preg_match('/bytes=0-(\d+)/', $rangeHeader[0], $matches);
            $lastByte = intval($matches[1] ?? $end);
        } else {
            $lastByte = $end;
        }

        cache()->put($sessionKey, [
            'session_url' => $sessionUrl,
            'bytes_uploaded' => $lastByte + 1,
            'upload_name' => $session['upload_name']
        ], 3600);

        return response()->json([
            'message' => "Chunk $chunkIndex uploaded",
            'status' => $status,
            'progress' => round((($lastByte + 1) / $totalSize) * 100)
        ]);
    }

    if ($status === 200 || $status === 201) { // final chunk
        $data = json_decode((string)$response->getBody(), true);

        // Make public
        try {
            $permission = new \Google\Service\Drive\Permission([
                'type' => 'anyone',
                'role' => 'reader',
            ]);
            $drive->permissions->create($data['id'], $permission);
        } catch (\Exception $e) {}

        cache()->forget($sessionKey);

        $fileInfo = $drive->files->get($data['id'], [
            'fields' => 'id,name,mimeType,webViewLink,webContentLink,thumbnailLink'
        ]);

        return response()->json([
            'message' => 'File upload complete',
            'file' => $fileInfo
        ]);
    }

    return response()->json([
        'error' => 'Unexpected status code',
        'status' => $status
    ], 500);
}


    public function delete($id)
    {
        $status = $this->resolver->status();

        if ($status['provider'] === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            [$client, $drive] = $this->googleClientFromTenant();
            $drive->files->update($id, new DriveFile(['trashed' => true]));
            return response()->json(['message' => 'Moved to trash']);
        }

        // // FileSentry/S3 — hard delete
        // $disk = $this->resolver->disk();
        // $disk->delete($id);
        // return response()->json(['message' => 'Deleted']);
    }

    public function viewFile($id)
    {
        $status = $this->resolver->status();
    
        if ($status['provider'] === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            [$client, $drive] = $this->googleClientFromTenant();
    
            try {
                // 1️⃣ Fetch file info
                $file = $drive->files->get($id, [
                    'fields' => 'id, name, mimeType, webViewLink, webContentLink'
                ]);
    
                // 2️⃣ Make file public so it works in other browsers too
                $permission = new \Google\Service\Drive\Permission([
                    'type' => 'anyone',
                    'role' => 'reader',
                ]);
                $drive->permissions->create($id, $permission);
    
                // 3️⃣ Re-fetch updated info (to get working links)
                $file = $drive->files->get($id, [
                    'fields' => 'id, name, mimeType, webViewLink, webContentLink, thumbnailLink'
                ]);
    
                // 4️⃣ Prepare both view and download links
                $viewLink = $file->getWebViewLink(); // opens in Google Drive preview
                $downloadLink = $file->getWebContentLink(); // direct download
    
                // Some file types (like Google Docs) don't have webContentLink
                if (!$downloadLink) {
                    $downloadLink = "https://drive.google.com/uc?id={$file->getId()}&export=download";
                }
    
                return response()->json([
                    'id' => $file->getId(),
                    'name' => $file->getName(),
                    'mime_type' => $file->getMimeType(),
                    'thumbnail' => $file->getThumbnailLink(),
                    'view_url' => $viewLink,
                    'download_url' => $downloadLink,
                    'message' => 'Public links generated successfully'
                ]);
    
            } catch (\Exception $e) {
                return response()->json([
                    'error' => 'google_token_invalid',
                    'message' => $e->getMessage(),
                    'action' => 'Please reconnect your Google Drive account.'
                ], 403);
            }
        }
    
        // Fallback for FileSentry/local storage
        $disk = $this->resolver->disk();
        $url = $disk->url($id);
        return response()->json([
            'view_url' => $url,
            'download_url' => $url
        ]);
    }

    public function downloadFile($id)
{
    $status = $this->resolver->status();

    if ($status['provider'] === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
        [$client, $drive] = $this->googleClientFromTenant();

        // 1️⃣ Get metadata
        $file = $drive->files->get($id, ['fields' => 'name, mimeType']);
        $mimeType = $file->getMimeType();
        $filename = $file->getName();

        // 2️⃣ Google Docs → EXPORT map
        $exportMap = [
            'application/vnd.google-apps.document'
                => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',

            'application/vnd.google-apps.spreadsheet'
                => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',

            'application/vnd.google-apps.presentation'
                => 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        ];

        // 3️⃣ Download OR Export
        if (isset($exportMap[$mimeType])) {
            // ✅ EXPORT (Google Docs/Sheets/Slides)
            $response = $drive->files->export(
                $id,
                $exportMap[$mimeType],
                ['alt' => 'media']
            );

            // Fix filename extension
            $filename = pathinfo($filename, PATHINFO_FILENAME);
            $filename .= match ($mimeType) {
                'application/vnd.google-apps.document' => '.docx',
                'application/vnd.google-apps.spreadsheet' => '.xlsx',
                'application/vnd.google-apps.presentation' => '.pptx',
            };

            $downloadMime = $exportMap[$mimeType];
        } else {
            // ✅ NORMAL FILE
            $response = $drive->files->get($id, ['alt' => 'media']);
            $downloadMime = $mimeType;
        }

        // 4️⃣ Stream content
        $content = $response->getBody()->getContents();

        return response($content, 200)
            ->header('Content-Type', $downloadMime)
            ->header('Content-Disposition', "attachment; filename=\"{$filename}\"");
    }

    // 🔹 Non-Google providers (unchanged)
    $disk = $this->resolver->disk();
    $filename = Str::of($id)->afterLast('/')->value();
    $stream = $disk->readStream($id);

    return Response::stream(function () use ($stream) {
        fpassthru($stream);
    }, 200, [
        'Content-Type' => $disk->mimeType($id) ?? 'application/octet-stream',
        'Content-Disposition' => "attachment; filename=\"{$filename}\"",
    ]);
}

   public function listTrash(Request $request)
{
    $lang = $request->input('lang', 'en');
    $status = $this->resolver->status();

    if ($status['provider'] !== MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
        return response()->json(['data' => [], 'meta' => []]);
    }

    [$client, $drive] = $this->googleClientFromTenant();

    // Inputs
    $pageSize = (int) $request->input('per_page', 50);
    $pageToken = $request->input('pageToken');
    $search = trim($request->input('search', ''));
    $sortBy = $request->input('sort_by', 'name');      
    $sortDirection = strtolower($request->input('sort_direction', 'asc'));

    // Build query (trashed items only)
    $query = "trashed = true";

    if ($search !== '') {
        $search = str_replace("'", "\\'", $search);
        $query .= " and name contains '{$search}'";
    }

    // Field mapping
    $sortMap = [
        'name' => 'name',
        'date' => 'modifiedTime',
        'size' => 'quotaBytesUsed',
    ];

    $orderBy = ($sortMap[$sortBy] ?? 'name') . " $sortDirection";

    // Google Drive list parameters
    $params = [
        'q' => $query,
        'pageSize' => $pageSize,
        'fields' => 'files(id, name, mimeType, size, modifiedTime, webViewLink, webContentLink, thumbnailLink), nextPageToken',
        'orderBy' => $orderBy,
    ];

    if ($pageToken) {
        $params['pageToken'] = $pageToken;
    }

    // Execute query
    $result = $drive->files->listFiles($params);
    $files = iterator_to_array($result->getFiles());
    $nextPageToken = $result->getNextPageToken();

    // Format items
    $formatted = [];
    $totalFolders = 0;
    $totalFiles = 0;

    foreach ($files as $file) {
        $isFolder = strpos($file->getMimeType(), 'folder') !== false;

        if ($isFolder) $totalFolders++;
        else $totalFiles++;

        $mimeType  = $file->getMimeType();
    $shortType = substr($mimeType, strpos($mimeType, '/') + 1);

    $mimeMap = [
        // Archives
        'x-zip-compressed' => 'zip',
        'zip'              => 'zip',
        'x-compressed'     => 'rar',

        // Documents
        'vnd.google-apps.document'                                  => 'docx',
        'vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
        'msword'                                                    => 'doc',
        'plain'                                                     => 'txt',

        // Spreadsheets
        'vnd.google-apps.spreadsheet'                               => 'xlsx',
        'vnd.openxmlformats-officedocument.spreadsheetml.sheet'    => 'xlsx',
        'vnd.ms-excel'                                              => 'xls',

        // Presentations
        'vnd.ms-powerpoint'                                        => 'ppt',
        'vnd.openxmlformats-officedocument.presentationml.presentation' => 'pptx',

        // Images
        'svg+xml'                                                   => 'svg',

        // Video
        'x-ms-wmv'                                                  => 'wmv',
        'x-matroska'                                                => 'mkv',
        'quicktime'                                                 => 'mov',

        // Audio
        'x-m4a'                                                     => 'm4a',
        'mpeg'                                                      => 'mp3',
        'vnd.dlna.adts'                                             => 'aac'
    ];

    $shortType = $mimeMap[$shortType] ?? $shortType;

        $formatted[] = [
            'type'          => $isFolder ? 'dir' : 'file',
            'id'            => $file->getId(),
            'name'          => DynamicTranslator::auto_translate($file->getName(),$lang),
            'size'          => $file->getSize() ? (int)$file->getSize() : 0,
            'size_formatted'=> $this->formatFileSize($file->getSize()),
            'timestamp'     => $file->getModifiedTime(),
            'date_formatted'=> $this->formatDate($file->getModifiedTime()),
            'mimetype'      =>  $shortType,
            'webViewLink'   => $file->getWebViewLink(),
            'webContentLink'=> $file->getWebContentLink(),
            'thumbnailLink' => $file->getThumbnailLink(),
            'is_folder'     => $isFolder,
            'fromType'      => 'GOOGLE_DRIVE',
        ];
    }

    return response()->json([
        'data' => $formatted,
        'nextPageToken' => $nextPageToken,
        'meta' => [
            'per_page' => $pageSize,
            'total_files' => $totalFiles,
            'total_folders' => $totalFolders,
        ],
        'current_folder' => 'trash'
    ]);
}

    public function restore($id)
    {
        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            return response()->json(['message' => 'Not supported'], 422);
        }

        [$client, $drive] = $this->googleClientFromTenant();
        $drive->files->update($id, new DriveFile(['trashed' => false]));
        return response()->json(['message' => 'Restored']);
    }

    public function hardDelete($id)
    {
        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            return $this->delete($id);
        }

        [$client, $drive] = $this->googleClientFromTenant();
        $drive->files->delete($id);
        return response()->json(['message' => 'Permanently deleted']);
    }

    /* -------------------- helpers -------------------- */

    protected function googleClientFromTenant(): array
    {
        $conf = GoogleDriveIntegration::where('user_id', auth()->id())->firstOrFail();

        $client = new GoogleClient();
        $client->setClientId($conf->client_id);
        $client->setClientSecret($conf->client_secret);
        $client->setAccessType('offline');
        $client->setScopes(['https://www.googleapis.com/auth/drive']);

        $accessToken = $client->fetchAccessTokenWithRefreshToken($conf->refresh_token);

        if (isset($accessToken['error'])) {
            // Throw exception with clear message
            throw new \Exception(
                $accessToken['error_description'] ?? $accessToken['error']
            );
        }

        $client->setAccessToken($accessToken);

        if ($client->isAccessTokenExpired()) {
            $accessToken = $client->fetchAccessTokenWithRefreshToken($conf->refresh_token);

            if (isset($accessToken['error'])) {
                throw new \Exception(
                    $accessToken['error_description'] ?? $accessToken['error']
                );
            }

            $client->setAccessToken($accessToken);
        }

        $service = new Drive($client);
        return [$client, $service];
    }

    public function getConnectedAccountEmail()
    {
        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            return response()->json(['message' => 'Not connected to Google Drive'], 422);
        }

        [$client, $drive] = $this->googleClientFromTenant();

        // Fetch account info
        $about = $drive->about->get(['fields' => 'user(emailAddress,displayName,photoLink)']);

        return response()->json([
            'email' => $about->getUser()->getEmailAddress(),
            'display_name' => $about->getUser()->getDisplayName(),
            'photo' => $about->getUser()->getPhotoLink(),
        ]);
    }

    public function rename(Request $request, $id)
    {
        $request->validate([
            'name' => 'required|string|max:255'
        ]);

        $status = $this->resolver->status();
        $newName = $request->name;

        if ($status['provider'] === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            [$client, $drive] = $this->googleClientFromTenant();

             // Get current file to determine parents & mimeType
            $file = $drive->files->get($id, ['fields' => 'id, name, mimeType, parents']);

            $currentName = (string) $file->getName();

            // If the passed name is the same as current (case-insensitive, trimmed) -> no-op
            if (strcasecmp(trim($currentName), $newName) === 0) {
                return response()->json([
                    'message' => 'Name unchanged',
                    'id' => $id,
                    'name' => $currentName
                ], 200);
            }
            
            $parents = $file->getParents() ?: ['root'];
            $parent = $parents[0];

            // If another file/folder with this name exists in same parent (and it's not this file), generate unique name
            $existsQuery = sprintf(
                // "name = '%s' and '%s' in parents and trashed = false and id != '%s'",
                "name = '%s' and '%s' in parents and trashed = false",
                addslashes($newName),
                $parent,
                $id
            );

            $existing = $drive->files->listFiles([
                'q' => $existsQuery,
                'fields' => 'files(id, name)',
                'pageSize' => 1
            ]);
           
            if (count($existing->getFiles()) > 0) {
                // create a unique name for the renamed item
                $newName = $this->generateUniqueNameForDrive($drive, $parent, $newName, strpos($file->getMimeType(), 'folder') !== false);
            }

            try {
                $updatedFile = $drive->files->update(
                    $id,
                    new \Google\Service\Drive\DriveFile(['name' => $newName]),
                    ['fields' => 'id, name']
                );
            } catch (\Exception $e) {
                $this->handleGoogleError($e, 'Rename');
            }

            return response()->json([
                'message' => 'File renamed',
                'id' => $updatedFile->getId(),
                'name' => $updatedFile->getName(),
            ]);
        }

        // Default for local/filesentry
        $disk = $this->resolver->disk();
        $pathInfo = pathinfo($id);
        $newPath = ($pathInfo['dirname'] !== '.' ? $pathInfo['dirname'] . '/' : '') . $request->name;

        if ($disk->exists($id)) {
            $disk->move($id, $newPath);
            return response()->json(['message' => 'File renamed', 'path' => $newPath]);
        }

        return response()->json(['error' => 'File not found'], 404);
    }

    public function breadcrumbs(Request $request)
    {
        $status = $this->resolver->status();

        if ($status['provider'] !== MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            return response()->json(['error' => 'Provider not supported'], 400);
        }

        $folderId = $request->input('folder_id', 'root');

        try {
            [$client, $drive] = $this->googleClientFromTenant();

            $breadcrumbs = [];

            // If root
            if ($folderId === 'root') {
                $breadcrumbs[] = [
                    'id' => 'root',
                    'name' => 'My Drive',
                    'is_root' => true
                ];
                return response()->json($breadcrumbs);
            }

            $currentId = $folderId;
            while ($currentId && $currentId !== 'root') {
                $file = $drive->files->get($currentId, ['fields' => 'id, name, parents']);
                $breadcrumbs[] = [
                    'id' => $file->getId(),
                    'name' => $file->getName(),
                    'is_root' => false
                ];

                // Step to parent if exists
                $parents = $file->getParents();
                $currentId = $parents ? $parents[0] : null;
            }

            // Finally add root
            $breadcrumbs[] = [
                'id' => 'root',
                'name' => 'My Drive',
                'is_root' => true
            ];

            // Reverse to get root → child → current
            $breadcrumbs = array_reverse($breadcrumbs);

            return response()->json($breadcrumbs);

        } catch (\Exception $e) {
            return response()->json([
                'error' => 'google_token_invalid',
                'message' => $e->getMessage(),
                'action' => 'Please reconnect your Google Drive account.'
            ], 403);
        }
    }

    private function generateUniqueNameForDrive($drive, $parentId, $name, $isFolder)
    {
        // Preserve extension for files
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
        while (true) {
            $query = sprintf(
                "name = '%s' and '%s' in parents and trashed = false",
                addslashes($candidate),
                $parentId
            );

            $res = $drive->files->listFiles([
                'q' => $query,
                'fields' => 'files(id)',
                'pageSize' => 1
            ]);

            if (count($res->getFiles()) === 0) {
                return $candidate;
            }

            $candidate = $base . " ({$i})" . $ext;
            $i++;
        }
    }

    /**
     * Handle Google API errors and throw user-friendly exceptions.
     */
    private function handleGoogleError($e, $context = 'Operation')
    {
        $message = $e->getMessage();
        
        if ($e instanceof \Google\Service\Exception) {
            $errors = $e->getErrors();
            foreach ($errors as $error) {
                if (isset($error['reason']) && $error['reason'] === 'storageQuotaExceeded') {
                    throw new \Exception(DynamicTranslator::auto_translate(
                        "Your Google Drive storage is full. Please clear some space or upgrade your plan.",
                        request()->input('lang', 'en')
                    ));
                }
            }
        }

        throw new \Exception("$context failed: " . $message);
    }
}

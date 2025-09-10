<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\MediaStorageSetting;
use App\Models\Tenant\FileSentryIntegration;
use App\Models\Tenant\GoogleDriveIntegration;
use App\Services\TenantStorageResolver;
use Google\Client as GoogleClient;
use Google\Service\Drive;
use Google\Service\Drive\DriveFile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Response;
use Illuminate\Support\Str;

class GoogleDriveController extends Controller
{
    public function __construct(private TenantStorageResolver $resolver) {}

    public function status()
    {
        return response()->json($this->resolver->status());
    }

    public function setProvider(Request $request)
    {
        $request->validate(['provider' => "required|in:GOOGLE_DRIVE,FILESENTRY,NONE"]);

        $s = MediaStorageSetting::first() ?? new MediaStorageSetting();
        $s->provider = $request->provider;
        $s->status   = 'disconnected';

        // auto-connect flag if config exists
        if ($request->provider === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE && GoogleDriveIntegration::first()) {
            $s->status = 'connected';
            $s->connected_at = now();
        }
        
        if ($request->provider === 'NONE') {
            $s->disconnected_at = now();
        }

        $s->save();
        return response()->json(['message' => 'Provider set', 'status' => $this->resolver->status()]);
    }

    public function listFiles(Request $request)
    {
        $status = $this->resolver->status();
        
        if ($status['provider'] === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            // Google Drive specific implementation
            [$client, $drive] = $this->googleClientFromTenant();
            
            $folderId = $request->input('folder', 'root');
            $search = $request->input('search', '');
            $pageSize = (int) $request->input('per_page', 50);
            $pageToken = $request->input('pageToken');
            
            // Build query for Google Drive
            $query = "'{$folderId}' in parents and trashed = false";
            if ($search) {
                $query .= " and name contains '{$search}'";
            }
            
            $params = [
                'q' => $query,
                'pageSize' => $pageSize,
                'fields' => 'files(id, name, mimeType, size, modifiedTime, webViewLink, webContentLink, thumbnailLink), nextPageToken',
                'orderBy' => 'name'
            ];
            
            if ($pageToken) {
                $params['pageToken'] = $pageToken;
            }
            
            $result = $drive->files->listFiles($params);
            $files = $result->getFiles();
            
            // Format files for consistent response
            $formattedFiles = array_map(function($file) {
                return [
                    'type' => strpos($file->getMimeType(), 'folder') !== false ? 'dir' : 'file',
                    'path' => $file->getId(),
                    'name' => $file->getName(),
                    'size' => $file->getSize(),
                    'timestamp' => $file->getModifiedTime(),
                    'mimetype' => $file->getMimeType(),
                    'url' => $file->getWebContentLink(),
                    'webViewLink' => $file->getWebViewLink(),
                    'thumbnailLink' => $file->getThumbnailLink()
                ];
            }, iterator_to_array($files));
            
            return response()->json([
                'data' => $formattedFiles,
                'total' => count($files),
                'nextPageToken' => $result->getNextPageToken(),
                'page' => $request->input('page', 1),
                'per_page' => $pageSize,
            ]);
        }
        
        // Default implementation for other providers
        $disk = $this->resolver->disk();
        $folder = $request->input('folder', '/');
        $search = $request->input('search', '');
        $sort = $request->input('sort', 'name');
        $order = $request->input('order', 'asc');
        $page = (int) $request->input('page', 1);
        $limit = (int) $request->input('per_page', 50);

        $items = collect($disk->listContents($folder === '/' ? '' : $folder, false));

        if ($search) {
            $q = mb_strtolower($search);
            $items = $items->filter(fn($i) => str_contains(mb_strtolower($i['name']), $q));
        }

        $items = match ($sort) {
            'date' => $items->sortBy('timestamp', SORT_REGULAR, $order === 'desc'),
            'size' => $items->sortBy('fileSize', SORT_REGULAR, $order === 'desc'),
            default => $items->sortBy('name', SORT_REGULAR, $order === 'desc'),
        };

        return response()->json([
            'data' => $items->forPage($page, $limit)->values()->all(),
            'total' => $items->count(),
            'page' => $page,
            'per_page' => $limit,
        ]);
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
            
            $fileMetadata = new DriveFile([
                'name' => $request->name,
                'mimeType' => 'application/vnd.google-apps.folder',
                'parents' => [$request->input('parent_id', 'root')]
            ]);
            
            $folder = $drive->files->create($fileMetadata);
            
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
        $path = trim($parent ? ($parent.'/'.trim($request->name,'/')) : trim($request->name,'/'), '/');

        $disk->makeDirectory($path);
        return response()->json(['message' => 'Folder created', 'path' => $path]);
    }

    public function upload(Request $request)
    {
        $status = $this->resolver->status();
        
        if ($status['provider'] === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            // Google Drive specific implementation
            $request->validate([
                'file' => 'required|file|max:51200',
                'parent_id' => 'nullable|string',
            ]);

            [$client, $drive] = $this->googleClientFromTenant();
            
            $file = $request->file('file');
            $parentId = $request->input('parent_id', 'root');
            
            $fileMetadata = new DriveFile([
                'name' => $file->getClientOriginalName(),
                'parents' => [$parentId]
            ]);
            
            $content = file_get_contents($file->getRealPath());
            $uploadedFile = $drive->files->create($fileMetadata, [
                'data' => $content,
                'mimeType' => $file->getMimeType(),
                'uploadType' => 'multipart',
                'fields' => 'id, name, mimeType, size, webContentLink'
            ]);
            
            return response()->json([
                'message' => 'Uploaded',
                'id' => $uploadedFile->getId(),
                'name' => $uploadedFile->getName(),
                'url' => $uploadedFile->getWebContentLink()
            ]);
        }
        
        // Default implementation for other providers
        $request->validate([
            'file' => 'required|file|max:51200',
            'folder' => 'nullable|string',
        ]);

        $disk = $this->resolver->disk();
        $folder = $request->input('folder', '');

        $storedPath = $disk->putFile($folder, $request->file('file'));
        return response()->json(['message' => 'Uploaded', 'path' => $storedPath]);
    }

    public function delete($id)
    {
        $status = $this->resolver->status();
        
        if ($status['provider'] === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            [$client, $drive] = $this->googleClientFromTenant();
            $drive->files->update($id, new DriveFile(['trashed' => true]));
            return response()->json(['message' => 'Moved to trash']);
        }

        // FileSentry/S3 — hard delete
        $disk = $this->resolver->disk();
        $disk->delete($id);
        return response()->json(['message' => 'Deleted']);
    }

    public function viewFile($id)
    {
        $status = $this->resolver->status();
        
        if ($status['provider'] === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            [$client, $drive] = $this->googleClientFromTenant();
            
            // Get file metadata
            $file = $drive->files->get($id, ['fields' => 'name, mimeType, webContentLink']);
            
            // For Google Drive, redirect to the webContentLink
            if ($file->getWebContentLink()) {
                return redirect($file->getWebContentLink());
            }
            
            // Fallback: download the file content
            $response = $drive->files->get($id, ['alt' => 'media']);
            return response($response->getBody()->getContents(), 200)
                ->header('Content-Type', $file->getMimeType());
        }
        
        // Default implementation for other providers
        $disk = $this->resolver->disk();
        $mime = method_exists($disk, 'mimeType') ? $disk->mimeType($id) : 'application/octet-stream';
        $contents = $disk->read($id);
        return response($contents, 200)->header('Content-Type', $mime);
    }

    public function downloadFile($id)
    {
        $status = $this->resolver->status();
        
        if ($status['provider'] === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            [$client, $drive] = $this->googleClientFromTenant();
            
            // Get file metadata
            $file = $drive->files->get($id, ['fields' => 'name, mimeType']);
            $filename = $file->getName();
            
            // Download file content
            $response = $drive->files->get($id, ['alt' => 'media']);
            $content = $response->getBody()->getContents();
            
            return response($content, 200)
                ->header('Content-Type', $file->getMimeType())
                ->header('Content-Disposition', "attachment; filename=\"{$filename}\"");
        }
        
        // Default implementation for other providers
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
        $status = $this->resolver->status();
        
        if ($status['provider'] !== MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            return response()->json(['data' => [], 'total' => 0]);
        }

        [$client, $drive] = $this->googleClientFromTenant();
        $pageSize = (int) $request->input('per_page', 50);
        $pageToken = $request->input('pageToken');
        
        $params = [
            'q' => "trashed = true",
            'pageSize' => $pageSize,
            'fields' => 'files(id, name, mimeType, size, modifiedTime), nextPageToken',
        ];
        
        if ($pageToken) {
            $params['pageToken'] = $pageToken;
        }
        
        $result = $drive->files->listFiles($params);
        $files = $result->getFiles();
        
        // Format files for consistent response
        $formattedFiles = array_map(function($file) {
            return [
                'id' => $file->getId(),
                'name' => $file->getName(),
                'mimetype' => $file->getMimeType(),
                'size' => $file->getSize(),
                'modifiedTime' => $file->getModifiedTime()
            ];
        }, iterator_to_array($files));

        return response()->json([
            'data' => $formattedFiles,
            'total' => count($files),
            'nextPageToken' => $result->getNextPageToken()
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
        $conf = GoogleDriveIntegration::firstOrFail();

        $client = new GoogleClient();
        $client->setClientId($conf->client_id);
        $client->setClientSecret($conf->client_secret);
        $client->setAccessType('offline');
        $client->setScopes(['https://www.googleapis.com/auth/drive']);
        $client->fetchAccessTokenWithRefreshToken($conf->refresh_token);

        $service = new Drive($client);
        return [$client, $service];
    }
}
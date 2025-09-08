<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\MediaStorageSetting;
use App\Models\Tenant\FileSentryIntegration;
use App\Models\Tenant\GoogleDriveIntegration;
use App\Services\TenantStorageResolver;
use Google\Client as GoogleClient;
use Google\Service\Drive;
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
        $request->validate(['provider' => "
            required,
            in:GOOGLE_DRIVE,FILESENTRY,NONE"
        ]);

        $s = MediaStorageSetting::first() ?? new MediaStorageSetting();
        $s->provider = $request->provider;
        $s->status   = 'disconnected';

        // auto-connect flag if config exists
        if ($request->provider === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE && GoogleDriveIntegration::first()) {
            $s->status = 'connected';
            $s->connected_at = now();
        }
        // if ($request->provider === 'filesentry' && FileSentryIntegration::first()) {
        //     $s->status = 'connected';
        //     $s->connected_at = now();
        // }
        if ($request->provider === 'NONE') {
            $s->disconnected_at = now();
        }

        $s->save();
        return response()->json(['message' => 'Provider set', 'status' => $this->resolver->status()]);
    }

    public function list(Request $request)
    {
        $disk   = $this->resolver->disk();
        $folder = $request->input('folder', '/'); // for Google: folderId or '/' for root
        $search = $request->input('search', '');
        $sort   = $request->input('sort', 'name'); // name|date|size
        $order  = $request->input('order', 'asc');
        $page   = (int) $request->input('page', 1);
        $limit  = (int) $request->input('per_page', 50);

        // listContents($folder, $deep = false) — we keep shallow for UI-level folder navigation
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
        $request->validate([
            'name' => 'required|string',
            'parent' => 'nullable|string', // id or path depending on provider
        ]);

        $disk = $this->resolver->disk();
        $parent = $request->input('parent', '');
        $path = trim($parent ? ($parent.'/'.trim($request->name,'/')) : trim($request->name,'/'), '/');

        $disk->makeDirectory($path);
        return response()->json(['message' => 'Folder created', 'path' => $path]);
    }

    public function upload(Request $request)
    {
        $request->validate([
            'file'   => 'required|file|max:51200', // 50MB sample
            'folder' => 'nullable|string',
        ]);

        $disk = $this->resolver->disk();
        $folder = $request->input('folder', '');

        $storedPath = $disk->putFile($folder, $request->file('file')); // returns provider key/id
        return response()->json(['message' => 'Uploaded', 'path' => $storedPath]);
    }

    public function delete($id)
    {
        $disk = $this->resolver->disk();

        // For Drive we’ll “trash” instead of hard delete:
        $status = $this->resolver->status();
        if ($status['provider'] === MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            [$client, $drive] = $this->googleClientFromTenant();
            $drive->files->update($id, new \Google\Service\Drive\DriveFile(['trashed' => true]));
            return response()->json(['message' => 'Moved to trash']);
        }

        // FileSentry/S3 — hard delete
        $disk->delete($id);
        return response()->json(['message' => 'Deleted']);
    }

    public function view($id)
    {
        $disk = $this->resolver->disk();
        $mime = method_exists($disk, 'mimeType') ? $disk->mimeType($id) : 'application/octet-stream';
        $contents = $disk->read($id);
        return response($contents, 200)->header('Content-Type', $mime);
    }

    public function download($id)
    {
        $disk = $this->resolver->disk();

        // some custom-built disks don’t support ->download(), so stream manually
        $stream = $disk->readStream($id);
        $filename = Str::of($id)->afterLast('/')->value();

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
        $q = "trashed = true";
        $result = $drive->files->listFiles([
            'q' => $q,
            'pageSize' => $pageSize,
            'fields' => 'files(id, name, mimeType, trashed, size, modifiedTime)',
        ]);

        return response()->json(['data' => $result->getFiles(), 'total' => count($result->getFiles())]);
    }

    public function restore($id)
    {
        $status = $this->resolver->status();
        if ($status['provider'] !== MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            return response()->json(['message' => 'Not supported'], 422);
        }

        [$client, $drive] = $this->googleClientFromTenant();
        $drive->files->update($id, new \Google\Service\Drive\DriveFile(['trashed' => false]));
        return response()->json(['message' => 'Restored']);
    }

    public function hardDelete($id)
    {
        $status = $this->resolver->status();
        if ($status['provider'] !== MediaStorageSetting::PROVIDER_GOOGLE_DRIVE) {
            return $this->delete($id); // for S3 already hard-deletes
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

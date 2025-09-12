<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Company;
use App\Models\Tenant\Filesentry;
use Google\Service\FirebaseRealtimeDatabase\ReenableDatabaseInstanceRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Request;

class FilesEntryController extends Controller
{
    public function register(Request $request)
    {
        $first = Filesentry::first();

        if (!$first) {
            $company = Company::first();

            $masterCompany = $company->masterCompany;

            $register = Filesentry::register($masterCompany->identifier, $masterCompany->email, "123456789");
        }

        return response()->json(['message' => 'Profile created']);
    }

    public function login(Request $request)
    {
        $filesEntry = Filesentry::first();

        $url = config("services.filesentry.url") . "/api/signin";

        $response = Http::asMultipart()->post($url, [
            'email' => $filesEntry->email,
            'password' => decrypt($filesEntry->password)
        ]);

        // Check if request was successful
        if ($response->successful()) {
            $data = $response->json();

            $filesEntry->update([
                "token" =>  $data["data"][0]["token"]
            ]);

            return response()->json([
                'success' => true,
                'status' => $response->status(),
                'message' => "login successfull",
                "filesEntry" => $filesEntry
            ]);
        }

        return response()->json([
            'error' => true,
            'status' => $response->status(),
            'message' => $response->body() ?? 'Login failed'
        ]);
    }

    public function listFiles(Request $request)
    {
        $filesEntry = Filesentry::first();

        if (!$filesEntry || !$filesEntry->token) {
            return response()->json([
                'error' => true,
                'message' => 'No authentication token found. Please login first.'
            ], 401);
        }

        $folderId = $request->input('folder', "root");
        $page     = max(1, (int) $request->input('pageToken', 1));
        $perPage  = max(1, (int) $request->input('per_page', 50));

        // 🔄 Fetch recursively (flattened)
        $files = $this->fetchFilesFlat($filesEntry->token, $folderId, $request);

        // Count files & folders
        $totalFiles   = $this->countFiles($files);
        $totalFolders = $this->countFolders($files);

        // ✅ Custom pagination (same as before)
        $offset   = ($page - 1) * $perPage;
        $paginated = array_slice($files, $offset, $perPage);

        return response()->json([
            'data'           => $paginated,
            'total'          => count($files),
            'total_files'    => $totalFiles,
            'total_folders'  => $totalFolders,
            'folder_counts'  => [], // keep for compatibility
            'nextPageToken'  => $request->has("pageToken") ? $page + 1 : 1, // Filesentry doesn’t provide
            'pageToken'      => $page,
            'per_page'       => $perPage,
            'sort_by'        => $request->input('sort_by', 'name'),
            'sort_direction' => $request->input('sort_direction', 'asc'),
            'current_folder' => $folderId,
        ]);
    }

    /**
     * Recursive fetch for folders/files - FLATTENED
     */
    private function fetchFilesFlat($token, $parentId = 0, $request)
    {
        $url = rtrim(config("services.filesentry.url"), "/") . "/api/getFileList";

        $params = [
            'token'         => $token,
            'parent_folder' => $parentId,
        ];

        if ($request->input('sort_by') && $request->input('sort_direction')) {
            $orderMap = [
                'name' => "name:{$request->input('sort_direction')}",
                'size' => "size:{$request->input('sort_direction')}",
                'date' => "date:{$request->input('sort_direction')}",
            ];
            $params['order_by'] = $orderMap[$request->input('sort_by')] ?? null;
        }

        if ($request->input('search')) {
            $params['search_key'] = $request->input('search');
        }

        $response = Http::get($url, $params);

        if (!$response->successful()) {
            return [];
        }

        $data = $response->json();
        $files = $data['data'] ?? [];

        $results = [];

        foreach ($files as $file) {
            $isFolder = ($file['assest_type'] ?? '') === 'folder'
                || ($file['img_type'] === null && $file['file_size'] == 0);

            $fileData = [
                'type'           => $isFolder ? 'dir' : 'file',
                'path'           => $file['key'],
                'name'           => $file['title_of_assest'],
                'size'           => (int) ($file['file_size'] ?? 0),
                'size_formatted' => $this->formatFileSize($file['file_size'] ?? 0),
                'timestamp'      => $file['modified_at'] ?? null,
                'date_formatted' => $this->formatDate($file['modified_at'] ?? null),
                'mimetype'       => $file['img_type'] ?? null,
                'url'            => $file['file_path'] ?? null,
                'webViewLink'    => $isFolder
                    ? null
                    : ($file['file_path'] ?? null),
                'thumbnailLink'  => $file['thumbnail_path'] ?? null,
                'is_folder'      => $isFolder,
            ];

            // 🔄 If it's a folder → get child count only
            if ($isFolder) {
                $children = $this->fetchFilesFlat($token, $file['key'], $request);

                $assetCount = count($children);
                $fileData['asset_count'] = $assetCount;
                $fileData['assets_text'] = sprintf('%02d Assets', $assetCount);
            }

            $results[] = $fileData;
        }

        return $results;
    }

    private function countFiles($items)
    {
        return collect($items)->where('is_folder', false)->count();
    }

    private function countFolders($items)
    {
        return collect($items)->where('is_folder', true)->count();
    }

    protected function formatFileSize($bytes)
    {
        if ($bytes == 0) {
            return '0 B';
        }

        $sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        $i = floor(log($bytes, 1024));
        return round($bytes / pow(1024, $i), 2) . ' ' . $sizes[$i];
    }

    private function formatDate($dateString)
    {
        if (!$dateString) {
            return null;
        }

        try {
            $date = new \DateTime($dateString);
            return $date->format('M j, Y');
        } catch (\Exception $e) {
            return $dateString;
        }
    }

    public function createFolder(Request $request)
    {
        $request->validate([
            'name'   => 'required|string',
            'parent_id' => 'nullable',
        ]);

        $filesEntry = Filesentry::first();

        $url = config("services.filesentry.url") . "/api/createFolder";

        $params = [
            "token" => $filesEntry->token,
            'folder_name' => $request->name,
        ];

        if ($request->parent_id) {
            $params["parent_folder"] = $request->parent_id;
        }

        $response = Http::asMultipart()->get($url, $params);

        if ($response->successful()) {
            $data = $response->json();

            return response()->json([
                'message' => 'Folder created',
                'folder_id' => $data["folder_id"],
                'name' => $request->name
            ]);
        }

        return response()->json([
            'error' => true,
            'status' => $response->status(),
            'message' => $response->body() ?? 'Folder not created'
        ]);
    }

    public function renameFolder(Request $request, $path)
    {
        $request->validate([
            'name'   => 'required|string',
        ]);

        $filesEntry = Filesentry::first();

        $url = config("services.filesentry.url") . "/api/createFolder";

        $params = [
            "token" => $filesEntry->token,
            'folder_name' => $request->name,
            'id' => $path,
        ];

        $response = Http::asMultipart()->get($url, $params);

        if ($response->successful()) {
            return response()->json([
                'message' => 'Folder Rename',
                'folder_id' => $path,
                'name' => $request->name
            ]);
        }

        return response()->json([
            'error' => true,
            'status' => $response->status(),
            'message' => $response->body() ?? 'Folder not Rename'
        ]);
    }

    public function delete(Request $request, $path)
    {
        $filesEntry = Filesentry::first();

        $url = config("services.filesentry.url") . "/api/deleteFiles/" . $filesEntry->token . "/" . $path;

        $response = Http::asMultipart()->get($url);

        if ($response->successful()) {
            return response()->json(['message' => 'Moved to trash']);
        }

        return response()->json([
            'error' => true,
            'status' => $response->status(),
            'message' => $response->body() ?? 'Not deleted'
        ]);
    }

    public function upload(Request $request)
    {
        $request->validate([
            'file' => 'required|file|max:51200',
            'parent_id' => 'nullable',
        ]);

        $filesEntry = Filesentry::first();

        $url = config("services.filesentry.url") . "/api/hexaFileUpload";

        $multipart = [
            [
                'name'     => 'token',
                'contents' => $filesEntry->token,
            ],
            [
                'name'     => 'hexa_file[]',  // ✅ must be array key
                'contents' => fopen($request->file('file')->getRealPath(), 'r'),
                'filename' => $request->file('file')->getClientOriginalName(),
            ],
        ];

        if ($request->parent_id) {
            $multipart[] = [
                'name'     => 'parent_folder',
                'contents' => $request->parent_id,
            ];
        }

        $response = Http::asMultipart()->post($url, $multipart);

        if ($response->successful()) {
            $json = $response->json();

            $uploadedFile = $json['data'][0];

            return response()->json([
                'message' => 'Uploaded',
                'id' => $uploadedFile['key'],
                'name' => $uploadedFile['title_of_assest'],
                'url' => $uploadedFile['file_path'],
            ]);
        }

        return response()->json([
            'error'   => true,
            'status'  => $response->status(),
            'message' => $response->body() ?? 'Error in file upload'
        ]);
    }

    public function download(Request $request, $path)
    {
        $filesEntry = Filesentry::first();

        $url = config("services.filesentry.url") . "/api/hexaFileDownload/" . $filesEntry->token . "/" . $path;

        $response = Http::asMultipart()->get($url);

        if ($response->successful()) {
            $json = $response->json();
            $downloadUrl = $json['data'][0]['shared_path'];

            // Get file content
            $fileResponse = Http::get($downloadUrl);

            if (!$fileResponse->ok()) {
                return response()->json([
                    'success' => false,
                    'msg' => 'Failed to download file',
                ], 400);
            }

            // Extract filename from ID (or you can hit another API for metadata if available)
            $filename = "downloaded_file_" . $path;

            return response($fileResponse->body(), 200)
                ->header('Content-Type', $fileResponse->header('Content-Type') ?? 'application/octet-stream')
                ->header('Content-Disposition', "attachment; filename=\"{$filename}\"");
        }

        return response()->json([
            'success' => false,
            'status'  => $response->status(),
            'message' => 'Failed to generate file download path',
        ], 400);
    }

    public function viewFile($path)
    {
        $filesEntry = Filesentry::first();

        $url = config("services.filesentry.url") . "/api/hexaFileDownload/" . $filesEntry->token . "/" . $path;

        $response = Http::get($url);

        if ($response->successful() && !empty($response['data'][0]['shared_path'])) {
            $json = $response->json();
            $viewUrl = $json['data'][0]['shared_path'];

            if ($viewUrl) {
                return $viewUrl;
            }

            return redirect()->away($viewUrl);
        }

        return response()->json([
            'success' => false,
            'status'  => $response->status(),
            'message' => 'Failed to generate file view path',
        ], 400);
    }

    public function folderDetail(Request $request, $path)
    {
        $filesEntry = Filesentry::first();

        $url = config("services.filesentry.url") . "/api/getFolderDetail/" . $filesEntry->token . "/" . $path;

        $response = Http::get($url);

        if ($response->successful()) {
            return response()->json($response->json());
        }

        return response()->json([
            'success' => false,
            'status'  => $response->status(),
            'message' => 'Failed to fetch folder detail',
        ], 400);
    }

    public function viewTrash(Request $request)
    {
        $filesEntry = Filesentry::first();

        if (!$filesEntry || !$filesEntry->token) {
            return response()->json([
                'error' => true,
                'message' => 'No authentication token found. Please login first.'
            ], 401);
        }

        $page    = max(1, (int) $request->input('page', 1));
        $perPage = max(1, (int) $request->input('per_page', 50));

        $url = rtrim(config("services.filesentry.url"), "/") . "/api/listAllTrash";

        $response = Http::asForm()->post($url, [
            "token" => $filesEntry->token,
            "start" => ($page - 1) * $perPage,
            "end"   => $perPage,
        ]);

        if (!$response->successful()) {
            return response()->json([
                'success' => false,
                'status'  => $response->status(),
                'message' => 'Failed to fetch trash details',
            ], 400);
        }

        $data = $response->json();
        $files = $data['data'] ?? [];

        $results = [];

        foreach ($files as $file) {
            $isFolder = false; // trash won’t have nested recursion

            $fileData = [
                'type'           => $isFolder ? 'dir' : 'file',
                'path'           => $file['key'],
                'name'           => $file['title_of_assest'] ?? null,
                'size'           => (int) ($file['file_size'] ?? 0),
                'size_formatted' => $this->formatFileSize($file['file_size'] ?? 0),
                'timestamp'      => $file['deleted_at'] ?? null,
                'date_formatted' => $this->formatDate($file['deleted_at'] ?? null),
                'mimetype'       => $file['file_type'] ?? null,
                'url'            => null,
                'webViewLink'    => null,
                'thumbnailLink'  => null,
                'is_folder'      => $isFolder,
            ];

            $results[] = $fileData;
        }

        return response()->json([
            'data'           => $results,
            'total'          => $data['total'] ?? count($files), // use API's total if provided
            'total_files'    => collect($results)->where('is_folder', false)->count(),
            'total_folders'  => collect($results)->where('is_folder', true)->count(),
            'folder_counts'  => [],
            'nextPageToken'  => null,
            'page'           => $page,
            'per_page'       => $perPage,
            'sort_by'        => $request->input('sort_by', 'name'),
            'sort_direction' => $request->input('sort_direction', 'asc'),
            'current_folder' => 'trash',
        ]);
    }

    public function restore(Request $request, $id)
    {
        $filesEntry = Filesentry::first();

        if (!$filesEntry || !$filesEntry->token) {
            return response()->json([
                'error' => true,
                'message' => 'No authentication token found. Please login first.'
            ], 401);
        }

        $url = rtrim(config("services.filesentry.url"), "/") . "/api/restoreTrashFile";

        // Filesentry API expects restore_id_list as a JSON array string
        $payload = [
            "token"          => $filesEntry->token,
            "restore_id_list"=> json_encode([["IDS" => (string) $id]]),
        ];

        $response = Http::asForm()->post($url, $payload);

        if ($response->successful()) {
            return response()->json(['message' => 'Restored']);
        }

        return response()->json([
            'success' => false,
            'status'  => $response->status(),
            'message' => 'Failed to restore file',
            'error'   => $response->json(),
        ], 400);
    }
}

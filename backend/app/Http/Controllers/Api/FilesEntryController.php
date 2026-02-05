<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Company;
use App\Models\Tenant\Filesentry;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\File;
use Storage;
use Aws\S3\MultipartUploader;
use Aws\Exception\MultipartUploadException;
use Aws\ResultInterface;
use Aws\CommandInterface;
use GuzzleHttp\Promise\PromiseInterface;
use Aws\S3\S3Client;
use Intervention\Image\ImageManagerStatic as Image;
use Illuminate\Support\Facades\Cache;
use Intervention\Image\ImageManager;
use App\Http\Resources\FilesResource;
use Intervention\Image\Drivers\Gd\Driver;
use App\Helpers\DynamicTranslator;


class FilesEntryController extends Controller
{
     

    /**
     * Attach system + tenant headers to every request
     */
    protected function httpWithSystemHeaders()
    {
        $company = Company::first();
        $masterCompany = $company->masterCompany;

        $tenant = $masterCompany->identifier;

        return Http::withoutVerifying()->withHeaders([
            'X-Source-System' => 'arches-crm',
            'X-Tenant'        => $tenant,
        ]);
    }

    public function register(Request $request)
    {
        $first = Filesentry::first();

        if (!$first) {
            $company = Company::first();
            $masterCompany = $company->masterCompany;

            $url = config("services.filesentry.url") . "/api/signup";

            $response = $this->httpWithSystemHeaders()
                ->asMultipart()
                ->post($url, [
                    'username' => $masterCompany->identifier,
                    'Email'    => $masterCompany->email,
                    'password' => "123456789",
                ]);

            return response()->json($response->json(), $response->status());
        }

        return response()->json(['message' => 'Profile already exists']);
    }

    public function login(Request $request)
    {
        $filesEntry = Filesentry::where('user_id', auth()->id())->first();

        $url = config("services.filesentry.url") . "/api/signin";

        $response = $this->httpWithSystemHeaders()
            ->asMultipart()
            ->post($url, [
                'email'    => $filesEntry->email,
                'password' => decrypt($filesEntry->password),
            ]);

        if ($response->successful()) {
            $data = $response->json();

            $filesEntry->update([
                "token" => $data["data"][0]["token"],
            ]);

            return response()->json([
                'success'     => true,
                'status'      => $response->status(),
                'message'     => "login successful",
                "filesEntry"  => $filesEntry,
            ]);
        }

        return response()->json([
            'error'   => true,
            'status'  => $response->status(),
            'message' => $response->body() ?? 'Login failed',
        ]);
    }

public function listFilesOnly(Request $request)
{
     $lang = $request->input('lang', 'en');
    
    // Force translation if not English
    if ($lang !== 'en' && !$request->has('translation')) {
        $request->merge(['translation' => true]);
    }
    $filesEntry = Filesentry::where('user_id', auth()->id())->first();

    if (!$filesEntry || !$filesEntry->token) {
        return response()->json([
            'error'   => true,
            'message' => DynamicTranslator::auto_translate('No authentication token found. Please login first.', $lang),
            ], 403);
    }

    $folderId = $request->input('folder', "root");
    $page     = max(1, (int) $request->input('page', 1));
    $perPage  = max(1, (int) $request->input('per_page', 50));
    $result = $this->fetchFilesOnly($filesEntry->token, $folderId, $page, $perPage, $request);
    $files = $result['files'];
    $meta = $result['meta'] ?? [];
     $total = $result['total'] ?? count($files);

    $files = isset($result['files']) ? $result['files'] : [];
    $result_files =[];
    foreach ($files as $files_data) {
        $files_data['name'] = DynamicTranslator::auto_translate($files_data['name'], $lang);
         $result_files[] = $files_data;
    }  
    return response()->json([
        'data'           => $result_files,
        'per_page'       => $perPage,
        'current_page'   => $page,
        'current_folder' => $folderId,
        'total'          => $total,
        'meta' => $meta
    ]);
}

private function fetchFilesOnly($token, $parentId = "root", $page = 1, $perPage = 50, $request = null)
{
    $url = rtrim(config("services.filesentry.url"), "/") . "/api/crm/files";

    $params = [
        'token'         => $token,
        'parent_folder' => $parentId,
        'type'          => 0, // type 0 = files only
        'start'         => $page,
        'end'           => $perPage,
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

    $response = $this->httpWithSystemHeaders()->get($url, $params);

    if (!$response->successful()) {
        return ['files' => [], 'total' => 0];
    }

    $data = $response->json();


    $files = $data['files'] ?? [];
    $meta = $data['meta'] ?? [];
    $total = $data['total'] ?? count($files);

    $results = [];
    foreach ($files as $file) {
        $results[] = [
               'type'           =>  'file',
                'path'           => $file['key'],
                'name'           => $file['title_of_assest'],
                'size'           => (int) ($file['file_size'] ?? 0),
                'size_formatted' => $this->formatFileSize($file['file_size'] ?? 0),
                'timestamp'      => $file['modified_at'] ?? null,
                'date_formatted' => $this->formatDate($file['modified_at'] ?? null),
                'mimetype'       => $file['img_type'] ?? null,
                'url'            => $file['file_path'] ?? null,
                'webViewLink'    => $file['file_path'] ?? null,
                'thumbnailLink'  => $file['thumbnail_path'] ?? null,
                'is_folder'      => null,
                 'fromType'      => 'FENTRY',
        ];
    }


    return ['files' => $results, 'total' => $total,'meta'=>$meta];
}



public function listFolders(Request $request)
{
    $filesEntry = Filesentry::where('user_id', auth()->id())->first();

    if (!$filesEntry || !$filesEntry->token) {
        return response()->json([
            'error'   => true,
            'message' => 'No authentication token found. Please login first.',
        ], 403);
    }

    $folderId = $request->input('folder', "root");

    $result = $this->fetchFolders($filesEntry->token, $folderId,$request);
    $lang = $request->input('lang', 'en');
    
    
    
    
    $folders = isset($result['folders']) ? $result['folders'] : [];
    $result_folder =[];
    foreach ($folders as $folder_data) {
        $folder_data['name'] = DynamicTranslator::auto_translate($folder_data['name'], $lang);
         $result_folder[] = $folder_data;
    }  

    $breadcrumbs = isset($result['breadcrumbs']) ? $result['breadcrumbs'] : [];
    $result_folder_bredcrumb =[];
    foreach ($breadcrumbs as $breadcrumb_data) {
        $breadcrumb_data['name'] = DynamicTranslator::auto_translate($breadcrumb_data['name'], $lang);
        $result_folder_bredcrumb[] = $breadcrumb_data;
    }  
    return response()->json([
        'folders'        => $result_folder,
        'current_folder' => $folderId,
        'breadcrumbs' =>  $result_folder_bredcrumb,
    ]);
}

private function fetchFolders($token, $parentId = "root",$request)
{
    $url = rtrim(config("services.filesentry.url"), "/") . "/api/crm/folders";

    $params = [
        'token'         => $token,
        'parent_folder' => $parentId,
        'type'          => 1, 
        'start'         => 1,
        'end'           => 1000, 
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

    $response = $this->httpWithSystemHeaders()->get($url, $params);


    if (!$response->successful()) {
        return ['folders' => []];
    }

    

    $data = $response->json();

    $folders = $data['folders'] ?? [];
    $breadcrumbs = $data['breadcrumbs'] ?? [];


    $results = [];
    foreach ($folders as $folder) {
        $results[] = [
            'id'   => $folder['id'],
            'name' => $folder['title_of_assest'],
            'files_count' => $folder['files_count'],
        ];
    }


    return ['folders' => $results,'breadcrumbs'=> $breadcrumbs];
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
            'name'      => 'required|string',
            'parent_id' => 'nullable',
        ]);

        $filesEntry = Filesentry::where('user_id', auth()->id())->first();

        $parentId = $request->parent_id ?? 0;
        $folderName = trim($request->name);

  
        $url = config("services.filesentry.url") . "/api/crm/create-file-folder";

        $params = [
            "token"       => $filesEntry->token,
            'folder_name' => $folderName,
        ];

        if ($request->parent_id) {
            $params["parent_folder"] = $request->parent_id;
        }

        $response = $this->httpWithSystemHeaders()->asMultipart()->get($url, $params);


        if ($response->successful()) {
            $data = $response->json();

            return response()->json([
                'message'   => 'Folder created',
                'folder_id' => $data["folder_id"] ?? null,
                'name'      => $folderName,
            ]);
        }

        return $this->handleFentryError($response, 'Folder creation');
    }

    public function renameFolder(Request $request, $path)
    {
        $request->validate([
            'name' => 'required|string',
        ]);

        $filesEntry = Filesentry::where('user_id', auth()->id())->first();

        $newName = trim($request->name);

      /*  // Get current folder detail to compare name and find parent
        $detailUrl = rtrim(config("services.filesentry.url"), "/") . "/api/getFolderDetail/" . $filesEntry->token . "/" . $path;
        $detailResp = $this->httpWithSystemHeaders()->get($detailUrl);
        $currentName = null;
        $parentFolder = 0;

        if ($detailResp->successful()) {
            $detailJson = $detailResp->json();
            $current = $detailJson['data'][0] ?? null;
            $currentName = $current['title_of_assest'] ?? null;
            // try to get parent id if API returns it
            $parentFolder = $current['parent_folder'] ?? ($request->input('parent_id') ?? 0);
        }

        if ($currentName !== null && strcasecmp(trim($currentName), $newName) === 0) {
            return response()->json([
                'message'   => 'Name unchanged',
                'folder_id' => $path,
                'name'      => $currentName,
            ], 200);
        }
*/
        $url = config("services.filesentry.url") . "/api/crm/rename-file-folder";

        $params = [
            "token"       => $filesEntry->token,
            'folder_name' => $newName,
            'id'          => $path,
        ];

        $response = $this->httpWithSystemHeaders()->asMultipart()->get($url, $params);

        if ($response->successful()) {
            return response()->json([
                'message'   => 'Folder renamed',
                'folder_id' => $path,
                'name'      => $newName,
            ]);
        }

        return $this->handleFentryError($response, 'Folder rename');
    }

    public function delete(Request $request, $path)
    {
        $filesEntry = Filesentry::where('user_id', auth()->id())->first();

        $url = config("services.filesentry.url") . "/api/deleteFiles/" . $filesEntry->token . "/" . $path;

        $response = $this->httpWithSystemHeaders()->asMultipart()->get($url);

        if ($response->successful()) {
            return response()->json(['message' => 'Moved to trash']);
        }

        return $this->handleFentryError($response, 'Delete');
    }

    public function deleteHard(Request $request, $path)
    {
        $filesEntry = Filesentry::where('user_id', auth()->id())->first();

        $url = config("services.filesentry.url") . "/api/deleteFilesHard/" . $filesEntry->token . "/" . $path;

        $response = $this->httpWithSystemHeaders()->asMultipart()->get($url);

        if ($response->successful()) {
            return response()->json(['message' => 'File Deleted']);
        }

        return $this->handleFentryError($response, 'Permanent delete');
    }

 public function chunkUpload(Request $request)
{
    $request->validate([
        "chunk"        => "required|file",
        "file_name"    => "required|string",
        "chunk_index"  => "required|integer",
        "total_chunks" => "required|integer",
        "parent_id"    => "nullable",
        "parent_ids"   => "required",
    ]);

    $original_fileName = $request->file_name;
    $parentId          = $request->parent_id;
    $chunkIndex        = (int) $request->chunk_index;
    $totalChunks       = (int) $request->total_chunks;

    // Handle parent folders
    $parentIds = $request->input('parent_ids', []);
    if (!is_array($parentIds)) {
        $parentIds = explode(',', $parentIds);
    }
    $parentIds = array_filter($parentIds, fn($id) => trim($id) !== '' && trim($id) !== 'My Drive');
    $folderPathPrefix = $parentIds ? implode('/', $parentIds) : '';

    // Tenant
    $company       = Company::first();
    $masterCompany = $company->masterCompany;
    $tenant        = $masterCompany->identifier;

    // S3 client
    $s3Client = new S3Client([
        'version'     => 'latest',
        'region'      => config('filesystems.disks.s3.region'),
        'credentials' => [
            'key'    => config('filesystems.disks.s3.key'),
            'secret' => config('filesystems.disks.s3.secret'),
        ],
        'http' => ['verify' => false],
    ]);

    $bucket = config('filesystems.disks.s3.bucket');
    $uploadId = null;

    // Handle duplicate filename on first chunk only
    if ($chunkIndex === 0) {
        $fileName = $this->getUniqueFileName($s3Client, $bucket, $tenant, $folderPathPrefix, $original_fileName);
        
        // Store the unique filename in cache for subsequent chunks
        $fileNameCacheKey = "upload_filename_{$tenant}_{$original_fileName}_" . md5($folderPathPrefix);
        Cache::put($fileNameCacheKey, $fileName, now()->addHours(24));
    } else {
        // Retrieve the filename from cache for subsequent chunks
        $fileNameCacheKey = "upload_filename_{$tenant}_{$original_fileName}_" . md5($folderPathPrefix);
        $fileName = Cache::get($fileNameCacheKey);
        
        if (!$fileName) {
            return response()->json([
                'success' => false,
                'message' => 'Upload session expired or filename not found',
            ], 400);
        }
    }

    // Build final S3 key
    $s3Key = "filesentry/{$tenant}/media" . ($folderPathPrefix ? "/{$folderPathPrefix}" : "") . "/{$fileName}";
    $cacheKey = "multipart_upload_{$tenant}_{$s3Key}";

    try {
        // First chunk: Initialize multipart upload
        if ($chunkIndex === 0) {
            $result = $s3Client->createMultipartUpload([
                'Bucket' => $bucket,
                'Key'    => $s3Key,
            ]);

            $uploadId = $result['UploadId'];
            
            // Store upload ID and parts info in cache
            Cache::put($cacheKey, [
                'upload_id' => $uploadId,
                'parts'     => [],
            ], now()->addHours(24));
        } else {
            // Retrieve existing upload ID
            $uploadData = Cache::get($cacheKey);
            
            if (!$uploadData) {
                return response()->json([
                    'success' => false,
                    'message' => 'Upload session expired or not found',
                ], 400);
            }
            
            $uploadId = $uploadData['upload_id'];
        }

        // Upload this chunk as a part
        $partNumber = $chunkIndex + 1;
        
        $result = $s3Client->uploadPart([
            'Bucket'     => $bucket,
            'Key'        => $s3Key,
            'UploadId'   => $uploadId,
            'PartNumber' => $partNumber,
            'Body'       => fopen($request->file('chunk')->getRealPath(), 'r'),
        ]);

        // Store part ETag
        $uploadData = Cache::get($cacheKey);
        $uploadData['parts'][] = [
            'PartNumber' => $partNumber,
            'ETag'       => $result['ETag'],
        ];
        Cache::put($cacheKey, $uploadData, now()->addHours(24));

        // Last chunk: Complete multipart upload
        if ($chunkIndex === $totalChunks - 1) {
            $uploadData = Cache::get($cacheKey);
            
            // Sort parts by PartNumber
            usort($uploadData['parts'], fn($a, $b) => $a['PartNumber'] <=> $b['PartNumber']);

            $s3Client->completeMultipartUpload([
                'Bucket'          => $bucket,
                'Key'             => $s3Key,
                'UploadId'        => $uploadId,
                'MultipartUpload' => ['Parts' => $uploadData['parts']],
            ]);

            // Clear caches
            Cache::forget($cacheKey);
            Cache::forget($fileNameCacheKey);

            // Get file size
            $object = $s3Client->headObject([
                'Bucket' => $bucket,
                'Key'    => $s3Key,
            ]);

            $fileSize = $object['ContentLength'];

            // Pass to forwardToHexa
            $this->forwardToHexa($fileName, $fileName, $parentId, $fileSize);

            // Generate temporary URL
            $fileUrl = Storage::disk('s3')->temporaryUrl($s3Key, now()->addMinutes(30));

            return response()->json([
                'success'   => true,
                'file_name' => $fileName,
                'progress'  => 100,
                's3_path'   => $fileUrl,
                'completed' => true,
            ]);
        }

        // Intermediate chunks
        return response()->json([
            'success'   => true,
            'file_name' => $fileName,
            'progress'  => round((($chunkIndex + 1) / $totalChunks) * 100),
            'completed' => false,
        ]);

    } catch (\Exception $e) {
        // Abort multipart upload on error
        if ($uploadId) {
            try {
                $s3Client->abortMultipartUpload([
                    'Bucket'   => $bucket,
                    'Key'      => $s3Key,
                    'UploadId' => $uploadId,
                ]);
                Cache::forget($cacheKey);
                if (isset($fileNameCacheKey)) {
                    Cache::forget($fileNameCacheKey);
                }
            } catch (\Exception $abortException) {
                \Log::error('Failed to abort multipart upload: ' . $abortException->getMessage());
            }
        }

        return response()->json([
            'success' => false,
            'message' => 'Upload failed',
            'error'   => $e->getMessage(),
        ], 500);
    }
}

/**
 * Get unique filename by checking S3 and appending number if needed
 */
private function getUniqueFileName($s3Client, $bucket, $tenant, $folderPathPrefix, $originalFileName)
{
    $pathInfo = pathinfo($originalFileName);
    $baseName = $pathInfo['filename'];
    $extension = isset($pathInfo['extension']) ? '.' . $pathInfo['extension'] : '';
    
    $fileName = $originalFileName;
    $counter = 1;
    
    while (true) {
        $s3Key = "filesentry/{$tenant}/media" . ($folderPathPrefix ? "/{$folderPathPrefix}" : "") . "/{$fileName}";
        
        try {
            // Check if file exists
            $s3Client->headObject([
                'Bucket' => $bucket,
                'Key'    => $s3Key,
            ]);
            
            // File exists, try next number
            $fileName = $baseName . " ({$counter})" . $extension;
            $counter++;
            
        } catch (\Aws\S3\Exception\S3Exception $e) {
            // File doesn't exist (404), use this filename
            if ($e->getStatusCode() === 404) {
                break;
            }
            // Other error, throw it
            throw $e;
        }
    }
    
    return $fileName;
}

private function forwardToHexa( $fileName, $original_fileName, $parentId,$fileSize)
{
    $filesEntry = Filesentry::where('user_id', auth()->id())->first();

    if (!$filesEntry || !$filesEntry->token) {
        return response()->json([
            'error'   => true,
            'message' => 'Filesentry token missing'
        ], 400);
    }

    $url = config("services.filesentry.url") . "/api/crm/file-upload";

    try {
           $http = $this->httpWithSystemHeaders()->asMultipart();

        $response = $http->post($url, [
                [
                    'name'     => 'token',
                    'contents' => $filesEntry->token,
                ],
                [
                    'name'     => 'parent_folder',
                    'contents' => $parentId,
                ],
                    [
                    'name'     => 'file_name',
                    'contents' => $fileName,
                ],
                 [
                    'name'     => 'orignal_file_name',
                    'contents' => $original_fileName,
                ],
                 [
                    'name'     => 'file_size',
                    'contents' => $fileSize,
                ],
            ]);
    } catch (\Exception $e) {

   
        return response()->json([
            'error' => true,
            'message' => 'File upload failed',
            'details' => $e->getMessage()
        ], 500);
    }



    return $response->json();
}



public function upload(Request $request)
{
    $request->validate([
        'file'      => 'required',
        'file.*'    => 'file|max:1048576',
        'parent_id' => 'nullable',
    ]);

    $filesEntry = Filesentry::where('user_id', auth()->id())->first();

    if (!$filesEntry || !$filesEntry->token) {
        return response()->json([
            'error' => true,
            'message' => 'Filesentry token missing'
        ], 400);
    }

    $parentId = $request->parent_id ?? 0;
    $url = config("services.filesentry.url") . "/api/hexaFileUpload";

    $multipart = [];

    // Token
    $multipart[] = [
        'name'     => 'token',
        'contents' => $filesEntry->token,
    ];

    // Parent folder
    if ($parentId) {
        $multipart[] = [
            'name'     => 'parent_folder',
            'contents' => $parentId,
        ];
    }

    // Loop files
    foreach ($request->file('file') as $file) {
        $multipart[] = [
            'name'     => 'hexa_file[]',
            'contents' => fopen($file->getRealPath(), 'r'),
            'filename' => $file->getClientOriginalName(),
        ];
    }

    // Send with system headers + verify=false
    $response = $this->httpWithSystemHeaders()->send('POST', $url, [
        'multipart' => $multipart
    ]);




    if ($response->successful()) {
        $json = $response->json();
         
        $uploadedFile = $json['data'][0];

        return response()->json([
            'message' => 'Uploaded',
            'id'      => $uploadedFile['key'],
            'name'    => $uploadedFile['title_of_assest'] ?? $uploadedFile['key'],
            'url'     => $uploadedFile['file_path'],
        ]);
    }


    return response()->json([
        'error'   => true,
        'status'  => $response->status(),
        'message' => $response->body(),
    ], $response->status());
}

    public function download(Request $request, $path)
    {
        $filesEntry = Filesentry::where('user_id', auth()->id())->first();

        $url = config("services.filesentry.url") . "/api/hexaFileDownload/" . $filesEntry->token . "/" . $path;

        $response = $this->httpWithSystemHeaders()->asMultipart()->get($url);

        if ($response->successful()) {
            $json = $response->json();
      
            $downloadUrl = $json['data'][0]['shared_path'];

          $fileResponse = Http::withOptions([
                'verify' => false
            ])->get($downloadUrl);

            if (!$fileResponse->ok()) {
                return response()->json([
                    'success' => false,
                    'msg'     => 'Failed to download file',
                ], 400);
            }

            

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
        $filesEntry = Filesentry::where('user_id', auth()->id())->first();

        $url = config("services.filesentry.url") . "/api/hexaFileDownload/" . $filesEntry->token . "/" . $path;

        $response = $this->httpWithSystemHeaders()->get($url);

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
        $filesEntry = Filesentry::where('user_id', auth()->id())->first();

        $url = config("services.filesentry.url") . "/api/getFolderDetail/" . $filesEntry->token . "/" . $path;

        $response = $this->httpWithSystemHeaders()->get($url);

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
        $lang = $request->input('lang', 'en');
        $filesEntry = Filesentry::where('user_id', auth()->id())->first();

        if (!$filesEntry || !$filesEntry->token) {
            return response()->json([
                'error'   => true,
                'message' => 'No authentication token found. Please login first.',
            ], 403);
        }

      $page    = max(1, (int) $request->input('page', 1));
        $perPage = max(1, (int) $request->input('per_page', 50));

        $params = [
            "token" => $filesEntry->token,
            "start" => $page - 1,
            "end"   => $perPage,
        ];

        // sorting
        if ($request->input('sort_by') && $request->input('sort_direction')) {
            $orderMap = [
                'name' => "name:{$request->input('sort_direction')}",
                'size' => "size:{$request->input('sort_direction')}",
                'date' => "date:{$request->input('sort_direction')}",
            ];

            if (isset($orderMap[$request->input('sort_by')])) {
                $params['order_by'] = $orderMap[$request->input('sort_by')];
            }
        }

        // search
        if ($request->filled('search')) {
            $params['search_key'] = $request->input('search');
        }

        $url = rtrim(config("services.filesentry.url"), "/") . "/api/listAllTrash";

        $response = $this->httpWithSystemHeaders()
            ->asForm()
            ->post($url, $params);

       
        if (!$response->successful()) {
            return response()->json([
                'success' => false,
                'status'  => $response->status(),
                'message' => 'Failed to fetch trash details',
            ], 400);
        }


        $data = $response->json();


   

        $files = $data['data'] ?? [];
         $meta = $data['meta'] ?? [];

        $results = [];

        foreach ($files as $file) {
            $isFolder = false;

            $fileData = [
                'type'           => $isFolder ? 'dir' : 'file',
                'path'           => $file['key'],
                'name'           =>  DynamicTranslator::auto_translate($file['title_of_assest'],$lang) ?? null,
                'size'           => (int) ($file['file_size'] ?? 0),
                'size_formatted' => $this->formatFileSize($file['file_size'] ?? 0),
                'timestamp'      => $file['deleted_at'] ?? null,
                'date_formatted' => $this->formatDate($file['deleted_at'] ?? null),
                'mimetype'       => $file['file_type'] ?? null,
                'url'            => null,
                 'webViewLink'    => $file['file_path'] ?? null,
                'thumbnailLink'  => $file['thumbnail_path'] ?? null,
                'is_folder'      => $isFolder,
                  'fromType'      => 'FENTRY',
            ];

            $results[] = $fileData;
        }

        return response()->json([
            'data'           => $results,
            'meta'           => $meta,
            'total'          => $data['total'] ?? count($files),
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
        $filesEntry = Filesentry::where('user_id', auth()->id())->first();

        if (!$filesEntry || !$filesEntry->token) {
            return response()->json([
                'error'   => true,
                'message' => 'No authentication token found. Please login first.',
            ], 403);
        }

        $url = rtrim(config("services.filesentry.url"), "/") . "/api/restoreTrashFile";

        $payload = [
            "token"           => $filesEntry->token,
            "restore_id_list" => json_encode([["IDS" => (string) $id]]),
        ];

        $response = $this->httpWithSystemHeaders()->asForm()->post($url, $payload);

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

    public function getBreadCrums(Request $request)
    {
        $filesEntry = Filesentry::where('user_id', auth()->id())->first();

        if (!$filesEntry || !$filesEntry->token) {
            return response()->json([
                'error'   => true,
                'message' => 'No authentication token found. Please login first.',
            ], 403);
        }

        $folderId = $request->input('folder_id', null);

        if (!$folderId) {
            return response()->json([
                'error'   => true,
                'message' => 'Folder ID is required',
            ], 400);
        }

        // 🔗 Call Filesentry API
        $url = rtrim(config("services.filesentry.url"), "/") . "/api/getBreadCrumb";

        $response = $this->httpWithSystemHeaders()->get($url, [
            "token"   => $filesEntry->token,
            "file_id" => $folderId,
        ]);

        if (!$response->successful()) {
            return response()->json([
                'error'   => true,
                'status'  => $response->status(),
                'message' => $response->body() ?? 'Failed to fetch breadcrumb',
            ], 400);
        }

        $data = $response->json();
        $crumbs = $data['data'] ?? [];

        $breadcrumbs = [];

        // Always include root
        $breadcrumbs[] = [
            "id"       => "root",
            "name"     => "My Filesentry",
            "is_root"  => true,
        ];

        foreach ($crumbs as $index => $crumb) {
            $breadcrumbs[] = [
                "id"       => $crumb['id'] ?? null,
                "name"     => $crumb['folder_name'] ?? 'Unknown',
                "is_root"  => false,
            ];
        }

        return response()->json($breadcrumbs);
    }

    private function generateUniqueNameForFilesentry($token, $parentId, $name, $isFolder, $request)
    {
        // get current immediate children of parent
        $children = $this->fetchFilesFlat($token, $parentId, $request);
        $existingNames = collect($children)->map(fn($c) => trim($c['name']))->all();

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
            $collision = collect($existingNames)->first(function ($n) use ($candidate) {
                return strcasecmp($n, $candidate) === 0;
            });

            if (!$collision) {
                return $candidate;
            }

            $candidate = $base . " ({$i})" . $ext;
            $i++;
        }
    }

    /**
     * Handle Filesentry API errors and return translated message.
     */
    private function handleFentryError($response, $context = 'Operation')
    {
        $status = $response->status();
        $body = $response->json();
        
        $message = $body['message'] ?? $response->body() ?? "$context failed";
        $lang = request()->input('lang', 'en');

        return response()->json([
            'error'   => true,
            'status'  => $status,
            'message' => DynamicTranslator::auto_translate($message, $lang),
        ], $status >= 400 ? $status : 400);
    }
}

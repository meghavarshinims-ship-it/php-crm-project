<?php

namespace App\Http\Controllers\Api;


use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Tenant\ContactUpload;

use Maatwebsite\Excel\Facades\Excel;
use Maatwebsite\Excel\HeadingRowImport;
use Illuminate\Support\Facades\Storage;


class ContactUploadController extends Controller
{
    public function store(Request $request)
    {
        $request->validate([
            'file' => 'required|file',
            'file_name' => 'required|string',
            'chunk_index' => 'required|integer',
            'total_chunks' => 'required|integer',
            'type' => 'required|string'
        ]);

        $chunk = $request->file('file');
        $fileName = $request->file_name;
        $type = $request->type;

        $tempDir = storage_path("app/contacts_uploads/temp/{$fileName}");
        if (!file_exists($tempDir)) mkdir($tempDir, 0777, true);

        // Save current chunk
        $chunk->move($tempDir, $request->chunk_index);

        // Check if all chunks are uploaded
        $uploadedChunks = array_diff(scandir($tempDir), ['.', '..']);
        $progress = round((count($uploadedChunks) / $request->total_chunks) * 100);

        // If all chunks uploaded, assemble final file
        if (count($uploadedChunks) == $request->total_chunks) {
            $finalPath = storage_path("app/contacts_uploads/{$fileName}");
            $out = fopen($finalPath, 'ab');

            for ($i = 0; $i < $request->total_chunks; $i++) {
                $chunkData = file_get_contents($tempDir . "/{$i}");
                fwrite($out, $chunkData);
            }

            fclose($out);

            // Remove temp chunks
            array_map('unlink', glob($tempDir . "/*"));
            rmdir($tempDir);

            // Save in DB
            $upload = ContactUpload::create([
                'user_id' => $request->user()->id,
                'file_name' => $fileName,
                'file_path' => "contacts_uploads/{$fileName}",
                'file_size' => filesize($finalPath),
                'type' => $type,
                'status' => 'uploaded'
            ]);

            return response()->json([
                'message' => 'File uploaded successfully',
                'upload_id' => $upload->id,
                'data' => $this->getMappingArray($upload->id),
                'progress' => 100
            ]);
        }

        return response()->json([
            'message' => 'Chunk uploaded',
            'chunk_index' => $request->chunk_index,
            'progress' => $progress
        ]);
    }

    /**
     * Get mapping: static DB fields + file headers
     */
    public function getMappingArray($upload_id)
    {
        $upload = ContactUpload::findOrFail($upload_id);

        // Static DB mapping
        $staticMapping = [
             'first_name' => 'First Name',
             'last_name'  => 'Last Name',
             'gender'     => 'Gender',
             'dob'  => 'Date Of Birth',
             'email'      => 'Email',
             'phone_no'   => 'Primary Number',
             'home_phone_no' => 'Secondary Phone Number',
             'tags' => 'Tags',
             'source' => 'Source',
             'followers' => 'Followers',
             'country' => 'Country',
             'state' => 'State',
             'city' => 'City',
             'zip_code' => 'Zip Code',
             'address' => 'Address',
        ];

        $filePath = storage_path('app/' . $upload->file_path);
        $fileMapping = [];
        $previewRows = [];

        if (($handle = fopen($filePath, 'r')) !== false) {
            $headers = fgetcsv($handle);

            if ($headers) {
                foreach ($headers as $header) {
                    $key = preg_replace('/[^a-z0-9_]/', '', strtolower(trim(str_replace(' ', '_', $header))));
                    $fileMapping[] = [
                        'key'   => $key,
                        'label' => $header
                    ];
                }
            }
            $rowCount = 0;
            while (($row = fgetcsv($handle)) !== false && $rowCount < 2) {
                $previewRows[] = array_combine($headers, $row);
                $rowCount++;
            }

            fclose($handle);
        }

        // Build final mapping while keeping original order
        $finalMapping = [];

        foreach ($fileMapping as $map) {
            $label = $map['label'];
            $key   = $map['key'];

            $values = [];
            foreach ($previewRows as $row) {
                $values[] = $row[$label] ?? null;
            }

            $finalMapping[] = [
                'key'     => $key,
                'label'   => $label,
                'preview' => $values
            ];
        }       

        return [
            'upload_id' => $upload->id,
            'file_name' => $upload->file_name,
            'type' => $upload->type,
            'static_mapping' => $staticMapping,
            'file_mapping' => $finalMapping,
           
        ];
    }

    /**
     * Save mapping sent from frontend
     */
    public function savemapping(Request $request, $upload_id)
    {
        $request->validate([
            'mapping' => 'required|array',
        ]);

        $upload = ContactUpload::findOrFail($upload_id);
        $upload->mapping = $request->mapping;
         $upload->status = 'processing';
        $upload->save();

        return response()->json([
            'message' => 'Mapping saved successfully',
            'upload_id' => $upload->id,
            'file_name' => $upload->file_name,
            'mapping' => $upload->mapping
        ]);
    }

public function getUserUploads(Request $request)
{
    $userId = auth()->id();
    $perPage = $request->query('per_page', 10); 
    $uploads = ContactUpload::where('user_id', $userId)
                ->orderBy('created_at', 'desc')
                ->paginate($perPage, [
                    'id',
                    'file_name',
                    'file_path',
                    'status',
                    'created_at',
                ]);

   return apiResponse(200, "Uploads retrived successfully", $uploads);
}
}

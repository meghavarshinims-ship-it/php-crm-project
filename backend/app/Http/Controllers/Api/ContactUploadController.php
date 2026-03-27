<?php

namespace App\Http\Controllers\Api;


use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Tenant\ContactUpload;
use App\Models\Tenant\ContactUploadLog;
use App\Helpers\DynamicTranslator;
use Maatwebsite\Excel\Facades\Excel;
use Maatwebsite\Excel\HeadingRowImport;
use Illuminate\Support\Facades\Storage;
use App\Constants\ContactMapping;
use App\Jobs\ProcessContactUpload;
use App\Models\Tenant\Employee;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;




class ContactUploadController extends Controller
{
    private $urlFields = [
        'facebook_url',
        'instagram_url',
        'linkedin_url',
    ];
public function store(Request $request)
{



    $request->validate([
        'file' => 'required|file',
        'file_name' => 'required|string',
        'chunk_index' => 'required|integer',
        'total_chunks' => 'required|integer',
        'type' => 'required|string',
        'upload_id' => 'required|string' // unique ID for this upload session
    ]);

    $chunk = $request->file('file');
    
    $fileName = $request->file_name;
    $type = $request->type;
    $uploadId = $request->upload_id;  // unique session
    
    // Unique temp directory per upload session
    $tempDir = storage_path("app/contacts_uploads/temp/{$uploadId}");
    if (!file_exists($tempDir)) mkdir($tempDir, 0777, true);

    // Save the chunk
    $chunk->move($tempDir, $request->chunk_index);

    // Calculate progress
    $uploadedChunks = array_diff(scandir($tempDir), ['.', '..']);
    $progress = round((count($uploadedChunks) / $request->total_chunks) * 100);

    // If all chunks uploaded, assemble final file
    if (count($uploadedChunks) == $request->total_chunks) {

        // NEW: make final file name unique
        $uniqueFileName = time() . "_" . $fileName;

        $finalPath = storage_path("app/contacts_uploads/{$uniqueFileName}");
        $out = fopen($finalPath, 'ab');

        for ($i = 0; $i < $request->total_chunks; $i++) {
            $chunkData = file_get_contents($tempDir . "/{$i}");
            fwrite($out, $chunkData);
        }

        fclose($out);

        // Delete temp folder
        array_map('unlink', glob($tempDir . "/*"));
        rmdir($tempDir);

        // Save upload record
        $upload = ContactUpload::create([
            'user_id' => $request->user()->id,
            'file_name' => $uniqueFileName,
            'file_path' => "contacts_uploads/{$uniqueFileName}",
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

    
         $staticMapping = ContactMapping::getDynamicFields();


        $filePath = storage_path('app/' . $upload->file_path);
        $fileMapping = [];
        $previewRows = [];

        if (($handle = fopen($filePath, 'r')) !== false) {
            $headers = fgetcsv($handle);

            if ($headers) {
                $headers = $this->sanitizeUtf8($headers);
                foreach ($headers as $header) {
                    $key = trim($header);
                    $fileMapping[] = [
                        'key'   => $key,
                        'label' => $header
                    ];
                }
            }
            $rowCount = 0;
            while (($row = fgetcsv($handle)) !== false && $rowCount < 2) {
                $row = $this->sanitizeUtf8($row);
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
            'check_existence' => 'boolean'
        ]);

        $upload = ContactUpload::findOrFail($upload_id);
        

        // Always check existence if requested (usually from Map CSV Headers "Next" click)
        if ($request->get('check_existence', true)) {
            $check = $this->runExistenceCheck($upload, $request->mapping);
            if ($check && $check['already_exists']) {
                return apiResponse(400, "Contacts already exist", [
                    'duplicate_count' => $check['duplicate_count'],
                    'duplicates' => $check['duplicates']
                ]);
            }
        }

        $upload->mapping = $request->mapping;
        $upload->status = 'Queued';
        $upload->processing_status = 'queued';
        $upload->save();

        return response()->json([
            'message' => 'Mapping saved successfully. Upload will be processed within 5 minutes.',
            'upload_id' => $upload->id,
            'file_name' => $upload->file_name,
            'mapping' => $upload->mapping
        ]);
    }

    /**
     * Internal existence check logic
     */
    private function runExistenceCheck($upload, $mapping)
    {
        $filePath = storage_path('app/' . $upload->file_path);

        if (!file_exists($filePath)) {
            return null;
        }

        $emailHeader = null;
        $phoneHeader = null;

        foreach ($mapping as $csvHeader => $dbField) {
            if ($dbField === 'email') $emailHeader = $csvHeader;
            if ($dbField === 'phone_no') $phoneHeader = $csvHeader;
        }

        if (!$emailHeader && !$phoneHeader) {
            return [
                'total_rows' => 0,
                'duplicate_count' => 0,
                'duplicates' => [],
                'already_exists' => false
            ];
        }

        $emailsInFile = [];
        $phonesInFile = [];
        
        $handle = fopen($filePath, 'r');
        if (!$handle) return null;

        $headers = fgetcsv($handle);
        if (!$headers) {
            fclose($handle);
            return [
                'total_rows' => 0,
                'duplicate_count' => 0,
                'duplicates' => [],
                'already_exists' => false
            ];
        }
        
        $headers = array_map('trim', $this->sanitizeUtf8($headers));
        
        $emailIdx = $emailHeader !== null ? array_search(trim($emailHeader), $headers) : false;
        $phoneIdx = $phoneHeader !== null ? array_search(trim($phoneHeader), $headers) : false;

        $totalRows = 0;
        while (($row = fgetcsv($handle)) !== false) {
            $totalRows++;
            
            if ($emailIdx !== false && !empty($row[$emailIdx])) {
                $email = trim($this->sanitizeUtf8($row[$emailIdx]));
                if ($email) $emailsInFile[] = $email;
            }
            
            if ($phoneIdx !== false && !empty($row[$phoneIdx])) {
                $phoneRaw = $this->sanitizeUtf8($row[$phoneIdx]);
                $phone = preg_replace('/[^0-9]/', '', $phoneRaw);
                if ($phone) $phonesInFile[] = $phone;
            }
        }
        fclose($handle);

        $foundEmails = [];
        if (!empty($emailsInFile)) {
            $foundEmails = \App\Models\Tenant\Contact::whereIn('email', array_unique($emailsInFile))
                ->pluck('email')
                ->toArray();
        }

        $foundPhones = [];
        if (!empty($phonesInFile)) {
            $foundPhones = \App\Models\Tenant\Contact::whereIn('phone_no', array_unique($phonesInFile))
                ->pluck('phone_no')
                ->toArray();
        }

        $allDuplicates = array_values(array_unique(array_merge($foundEmails, $foundPhones)));

        return [
            'total_rows' => $totalRows,
            'duplicate_count' => count($allDuplicates),
            'duplicates' => $allDuplicates,
            'found_emails' => $foundEmails,
            'found_phones' => $foundPhones,
            'already_exists' => count($allDuplicates) > 0
        ];
    }

public function getUserUploads(Request $request)
{
    $userId = auth()->id();

    // limit per page
    $limit = $request->filled('limit') 
        ? (int)$request->limit 
        : config('crm.limit', 10);

    $uploads = ContactUpload::where('user_id', $userId)
        ->with(['employee:id,first_name,last_name,work_email']);

    // Filter by status if provided
    if ($request->filled('status')) {
        $uploads->where('status', $request->status);
    } else {
        // Default filter
        $uploads->whereNotIn('status', ['uploaded']);
    }

    if ($request->filled('date_from')) {
        $uploads->whereDate('created_at', '>=', $request->date_from);
    }

    // Apply date_to filter
    if ($request->filled('date_to')) {
        $uploads->whereDate('created_at', '<=', $request->date_to);
    }

    $uploads = $uploads
        ->orderBy('created_at', 'desc')
        ->paginate(
            $limit,
            [
                'id',
                'file_name',
                'file_path',
                'user_id',
                'type',
                'status',
                'created_at',
                'completed_at',
            ]
        );

    $allUserUploads = ContactUpload::where('user_id', $userId)
        ->orderBy('created_at', 'asc')
        ->get(['id', 'file_name', 'created_at']);

    // Get language and translation settings
    $lang = $request->get('lang', 'en');
    $translate = $request->get('translation', false);

    $uploads->getCollection()->transform(function ($upload) use ($allUserUploads, $lang, $translate) { 
        // Process file name
        if ($upload->file_name) {
            $cleanName = preg_replace('/^[0-9]+_/', '', $upload->file_name);
            
            $extension = pathinfo($cleanName, PATHINFO_EXTENSION);
            $baseName = pathinfo($cleanName, PATHINFO_FILENAME);
            
            $duplicateCount = 0;
            foreach ($allUserUploads as $otherUpload) {
                if ($otherUpload->id === $upload->id) {
                    break;
                }
                
                $otherCleanName = preg_replace('/^[0-9]+_/', '', $otherUpload->file_name);
                $otherExtension = pathinfo($otherCleanName, PATHINFO_EXTENSION);
                $otherBaseName = pathinfo($otherCleanName, PATHINFO_FILENAME);
                
                if ($otherBaseName === $baseName && $otherExtension === $extension) {
                    $duplicateCount++;
                }
            }
            
            if ($duplicateCount > 0) {
                $cleanName = $baseName . '(' . $duplicateCount . ').' . $extension;
            }
            
            // FORCE TRANSLATION FOR TESTING
            $forceTranslate = true;
            
            if ($forceTranslate) {
                $upload->file_name = DynamicTranslator::auto_translate($cleanName, $lang);
            } else {
                $upload->file_name = $cleanName;
            }
        }

        if ($upload->status === 'completed' && $upload->file_path) {
            $actualFileName = $upload->getRawOriginal('file_name');
            $paths = ["contacts_uploads/{$actualFileName}", storage_path("app/contacts_uploads/{$actualFileName}"), $upload->file_path];
            
            foreach ($paths as $path) {
                if (str_starts_with($path, 'contacts_uploads/') && Storage::exists($path)) {
                    Storage::delete($path);
                    break;
                } elseif (file_exists($path)) {
                    unlink($path);
                    break;
                }
            }
        }

        if ($upload->employee) {
            $upload->employee->setAttribute('name', trim(($upload->employee->first_name ?? '') . ' ' . ($upload->employee->last_name ?? '')));
            $upload->employee->setAttribute('email', $upload->employee->work_email);
        }

        // FIX: Use refactorDateTimezone with default timezone handling
        if ($upload->created_at) {
            $formattedCreated = refactorDateTimezone($upload->created_at, 'M d, Y h:i a', false);
            $upload->formatted_created_at = $translate ? DynamicTranslator::auto_translate($formattedCreated, $lang) : $formattedCreated;
        } else {
            $upload->formatted_created_at = null;
        }
        
        if ($upload->completed_at) {
            $formattedCompleted = refactorDateTimezone($upload->completed_at, 'M d, Y h:i a', false);
            $upload->formatted_completed_at = $translate ? DynamicTranslator::auto_translate($formattedCompleted, $lang) : $formattedCompleted;
        } else {
            $upload->formatted_completed_at = null;
        }

        // Apply translation if needed
        if ($translate && $lang !== 'en') {
            if ($upload->formatted_created_at) {
                $upload->formatted_created_at = DynamicTranslator::auto_translate($upload->formatted_created_at, $lang);
            }
            if ($upload->formatted_completed_at) {
                $upload->formatted_completed_at = DynamicTranslator::auto_translate($upload->formatted_completed_at, $lang);
            }
        }

        return $upload;
    });

    return apiResponse(200, "Uploads retrieved successfully", $uploads);
}


/**
 * Get upload logs with totals and pagination
 */
public function getUploadLogs(Request $request, $upload_id)
{
    $upload = ContactUpload::findOrFail($upload_id);

    // Check authorization
    if ($upload->user_id !== auth()->id()) {
        return apiResponse(403, "Unauthorized access", null);
    }

    // Get totals
    $totals = [
        'total_rows' => $upload->total_rows ?? 0,
        'success_count' => $upload->success_count ?? 0,
        'warning_count' => $upload->warning_count ?? 0,
        'error_count' => $upload->error_count ?? 0,
        'processing_status' => $upload->processing_status,
    ];

    // Avoid division by zero
    $total = $totals['total_rows'] > 0 ? $totals['total_rows'] : 1;

    $totals['success_percentage'] = round(($totals['success_count'] / $total) * 100, 2);
    $totals['warning_percentage'] = round(($totals['warning_count'] / $total) * 100, 2);
    $totals['error_percentage'] = round(($totals['error_count'] / $total) * 100, 2);

    // Get logs with cursor pagination
    $perPage = $request->query('per_page', 10);
    $cursor = $request->query('cursor');
    $statusFilter = $request->query('status');

    $logsQuery = ContactUploadLog::where('upload_id', $upload_id)
        ->orderBy('row_number', 'asc');
    
    if (!empty($statusFilter)) {
        $logsQuery->where('status', $statusFilter);
    }

    // Apply cursor if provided
    if ($cursor) {
        $logsQuery->where('id', '>', $cursor);
    }
 $lang = $request->get('lang', 'en');
    $translate = $request->get('translation', false);
    
    // FORCE TRANSLATION FOR TESTING (or use $translate variable)
    $forceTranslate = true;
    
    $logs = $logsQuery->limit($perPage)->get();

    // Transform logs to include contact details
    $transformedLogs = $logs->map(function ($log) use ($lang, $forceTranslate) {
        $data = $log->data ?? [];
        
         $firstName = $data['first_name'] ?? '';
        $lastName = $data['last_name'] ?? '';
        $message = $log->message;
        $status = $log->status; 
        
        if ($forceTranslate) {
            $message = DynamicTranslator::auto_translate($message, $lang);
            $status = DynamicTranslator::auto_translate($status, $lang); // Translate status
        }
        
        return [
            'id' => $log->id,
            'row_number' => $log->row_number - 1,
            'status' => $status, // Changed from $log->status to $status
            'first_name' => $firstName,
            'last_name' => $lastName,
            'email' => $data['email'] ?? '',
            'message' => $message,
            'created_at' => $log->created_at ? ($forceTranslate ? DynamicTranslator::auto_translate(refactorDateTimezone($log->created_at, 'M d, Y h:i a', false), $lang) : refactorDateTimezone($log->created_at, 'M d, Y h:i a', false)) : null,
        ];
    })->filter(); // Remove null entries

    // Get next cursor
    $nextCursor = $logs->isNotEmpty() ? $logs->last()->id : null;
    
   $fileName = $upload->file_name;
    if ($fileName) {
        // Remove timestamp prefix (numbers followed by underscore at the beginning)
        $cleanName = preg_replace('/^[0-9]+_/', '', $fileName);
        
        if ($forceTranslate) {
            $fileName = DynamicTranslator::auto_translate($cleanName, $lang);
        } else {
            $fileName = $cleanName;
        }
    }


    return apiResponse(200, "Upload logs retrieved successfully", [
        'upload' => [
            'id' => $upload->id,
            'file_name' => $fileName, // Changed from $upload->file_name to $fileName
            'type' => $upload->type,
        ],
        'totals' => $totals,
        'logs' => $transformedLogs,
        'pagination' => [
            'next_cursor' => $nextCursor,
            'has_more' => $logs->count() === $perPage,
        ],
    ]);
}

public function downloadCsv($upload_id, Request $request)
{
    $statusFilter = $request->query('status');

    $logsQuery = ContactUploadLog::where('upload_id', $upload_id)
        ->orderBy('row_number', 'asc');

    if (!empty($statusFilter)) {
        $logsQuery->where('status', $statusFilter);
    }

    $logs = $logsQuery->get();

    $filename = "upload_logs_{$upload_id}.csv";

    $headers = [
        "Content-type"        => "text/csv",
        "Content-Disposition" => "attachment; filename={$filename}",
        "Pragma"              => "no-cache",
        "Cache-Control"       => "must-revalidate, post-check=0, pre-check=0",
        "Expires"             => "0"
    ];

    $columns = [
   
        'first_name',
        'last_name',
        'email',
        'status',
        'message',
        'created_at'
    ];

    $callback = function () use ($logs, $columns) {
        $file = fopen('php://output', 'w');

        // Header row
        fputcsv($file, $columns);

        foreach ($logs as $log) {
            $data = $log->data ?? [];

            fputcsv($file, [
 
                $data['first_name'] ?? '',
                $data['last_name'] ?? '',
                $data['email'] ?? '',
                $log->status,
                $log->message,
                $log->created_at,
            ]);
        }

        fclose($file);
    };

    return response()->stream($callback, 200, $headers);
}

    /**
     * Recursive UTF-8 sanitation to prevent "Malformed UTF-8 characters" errors
     */
    private function sanitizeUtf8($data)
    {
        if (is_array($data)) {
            foreach ($data as $key => $value) {
                $data[$key] = $this->sanitizeUtf8($value);
            }
            return $data;
        }

        if (is_string($data)) {
            // Remove invalid UTF-8 sequences and convert to UTF-8
            return mb_convert_encoding($data, 'UTF-8', 'UTF-8');
        }

        return $data;
    }


}
<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Imports\ContactImport;
use App\Models\ImportJob;
use App\Models\Tenant\Company;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use App\Notifications\ImportFailedNotification;

class ContactImportController extends Controller
{
    public function import(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt',
        ]);

        $company = Company::first();
        $user = $request->user();
        $masterCompany = $company->masterCompany;

        $rowCount = $this->getCsvRowCount($request->file('file')->getRealPath());

        if ($rowCount > 30000) {
            return response()->json([
                'success' => false,
                'message' => "The file contains {$rowCount} records. Maximum allowed is 30,000.",
            ], 422);
        }

        $originalExtension = $request->file('file')->getClientOriginalExtension();

        // ✅ Generate unique file name
        $uniqueFileName = sprintf(
            'import-%s-%s-%s.%s',
            ImportJob::TYPE_CONTACT,
            now()->format('Y-m-d-H-i-s'),
            Str::uuid(),
            $originalExtension
        );

        // ✅ Store the file in local storage
        $storedFilePath = $request->file('file')->storeAs('imports', $uniqueFileName, 'public');

        try {
            // ✅ Create a new import job entry in master DB
            ImportJob::create([
                'company_id'    => $masterCompany->id,
                'file_name'     => $storedFilePath,
                'type'          => ImportJob::TYPE_CONTACT,
                "user_id"       => $user->id,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'File uploaded successfully. The import will be processed in the background shortly.',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create import job: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Count number of data rows in a CSV file
     */
    private function getCsvRowCount(string $filePath): int
    {
        $count = 0;
        if (($handle = fopen($filePath, 'r')) !== false) {
            while (fgetcsv($handle) !== false) {
                $count++;
            }
            fclose($handle);
        }

        // Subtract 1 for the header row if the file has at least one line
        return $count > 0 ? $count - 1 : 0;
    }

    public function downloadDemo()
    {
        $filename = 'contact-import-demo.csv';
        $headers = ['Name', 'Phone No', 'Tags', 'Agent', 'Date'];

        $dummyData = [
            'John Doe',
            '(801) 358-9374',
            'Tag1, Tag2',
            'agent@example.com',
            'June 21, 2025'
        ];

        $handle = fopen(storage_path("app/$filename"), 'w+');
        fputcsv($handle, $headers);
        fputcsv($handle, $dummyData);
        fclose($handle);

        return response()->download(storage_path("app/$filename"));
    }
}

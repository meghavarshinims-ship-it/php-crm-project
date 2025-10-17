<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ImportJob;
use App\Models\Tenant\Company;
use Illuminate\Support\Str;
use Illuminate\Http\Request;

class EmployeeImportController extends Controller
{
    public function downloadDemo()
    {
        $filename = 'employee-import-demo.csv';
        $headers = ['Username', 'Name', 'Email', 'Mobile No'];

        $dummyData = [
            'john',
            'John Doe',
            'agent@example.com',
            '(801) 358-9374',
        ];

        $handle = fopen(storage_path("app/$filename"), 'w+');
        fputcsv($handle, $headers);
        fputcsv($handle, $dummyData);
        fclose($handle);

        return response()->download(storage_path("app/$filename"));
    }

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
            ImportJob::TYPE_EMPLOYEE,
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
                'type'          => ImportJob::TYPE_EMPLOYEE,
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
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Imports\ContactImport;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use Illuminate\Support\Facades\Storage;
use App\Notifications\ImportFailedNotification;

class ContactImportController extends Controller
{
    public function import(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt',
        ]);

        $import = new ContactImport;
        $import->import($request->file('file'));

        $failures = $import->failures();

        if ($failures->isNotEmpty()) {
            $failedRows = [];

            foreach ($failures as $failure) {
                $row = $failure->values();
                $row['error'] = implode(', ', $failure->errors());
                $failedRows[] = $row;
            }

            $filename = 'failed-contacts-' . now()->format('Y-m-d-H-i-s') . '.csv';

            // Convert failed rows to CSV
            $csv = fopen('php://temp', 'w+');

            // Add headers dynamically based on first row
            if (!empty($failedRows)) {
                fputcsv($csv, array_keys($failedRows[0]));
            }

            foreach ($failedRows as $row) {
                fputcsv($csv, $row);
            }

            rewind($csv);
            $csvContent = stream_get_contents($csv);
            fclose($csv);

            // Save to public disk for accessible URL
            Storage::disk('public')->put($filename, $this->arrayToCsv($failedRows));

            // Notify user with URL
            $user = $request->user();
            $user->notify(new ImportFailedNotification($filename));
        }

        $failureCount = count($failures);

        $checkSuccess = $failureCount > 0;

        return response()->json([
            'success' => $checkSuccess ? false : true,
            'message' => 'Import completed.',
            'failures' => $failures,
        ], $checkSuccess ? 422 : 200);
    }

    private function arrayToCsv($array)
    {
        $handle = fopen('php://temp', 'r+');
        if (isset($array[0])) {
            fputcsv($handle, array_keys($array[0]));
        }
        foreach ($array as $row) {
            fputcsv($handle, $row);
        }
        rewind($handle);
        $csv = stream_get_contents($handle);
        fclose($handle);
        return $csv;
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

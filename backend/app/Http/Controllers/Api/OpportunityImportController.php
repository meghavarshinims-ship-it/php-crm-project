<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Imports\OpportunityImport;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use Illuminate\Support\Facades\Storage;
use App\Notifications\ImportFailedNotification;
use Illuminate\Support\Facades\Notification;
use App\Notifications\ImportFailedOpportunityNotification;

class OpportunityImportController extends Controller
{
    public function import(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt',
        ]);

        $import = new OpportunityImport;
        $import->import($request->file('file'));

        $failures = $import->failures();

        if ($failures->isNotEmpty()) {
            $failedRows = [];

            foreach ($failures as $failure) {
                $row = $failure->values();
                $row['error'] = implode(', ', $failure->errors());
                $failedRows[] = $row;
            }

            $filename = 'failed-opportunities-' . now()->format('Y-m-d-H-i-s') . '.csv';

            $csv = fopen('php://temp', 'w+');

            if (!empty($failedRows)) {
                fputcsv($csv, array_keys($failedRows[0]));
            }

            foreach ($failedRows as $row) {
                fputcsv($csv, $row);
            }

            rewind($csv);
            $csvContent = stream_get_contents($csv);
            fclose($csv);

            Storage::disk('public')->put($filename, $this->arrayToCsv($failedRows));

            $user = $request->user();
            
            Notification::route(
                'mail',
                $user->work_email
            )->notify(new ImportFailedOpportunityNotification($filename));
        }

        return response()->json([
            'success' => true,
            'message' => 'Opportunity import completed.',
            'failures' => $failures,
        ]);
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
        $filename = 'opportunity-import-demo.csv';
        $headers = [
            'Contact Name', 'Email', 'Phone No', 'Opportunity Name',
            'Stage', 'Status', 'Owner', 'Follower', 'Tags'
        ];

        $dummyData = [
            'John Doe', 'john@gmail.com', '(801) 358-9374', 'Demo Deal',
            'Prospecting', 'New', 'owner@example.com', 'follower@example.com', 'Tag1, Tag2'
        ];

        $handle = fopen(storage_path("app/$filename"), 'w+');
        fputcsv($handle, $headers);
        fputcsv($handle, $dummyData);
        fclose($handle);

        return response()->download(storage_path("app/$filename"));
    }
}

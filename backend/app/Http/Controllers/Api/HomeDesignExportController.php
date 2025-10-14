<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\HomeDesign;
use Illuminate\Http\Request;
use Barryvdh\DomPDF\Facade\Pdf;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\HomeDesignExport;

class HomeDesignExportController extends Controller
{
    /**
     * Handle the incoming request for exporting home designs
     */
    public function __invoke(Request $request)
    {
        try {
            $fileName = 'home-designs-' . now()->format('d-m-y-h_i_s');
            $homeDesigns = HomeDesign::applyFilters($request->all())->with(['status', 'homeDesignStory','homeDesignSeries'])
                ->orderBy('name', 'asc')
                ->get();

            if ($request->type == "CSV") {
                return Excel::download(new HomeDesignExport($homeDesigns), "$fileName.csv");
            }

            // Format data for PDF
            $homeDesigns = $homeDesigns->map(function ($homeDesign) {
                return [
                    "name" => $homeDesign->name ?? '',
            
                   "square_footage" => $this->formatNumber($homeDesign->square_footage),
                    "bedrooms"       => $this->formatNumber($homeDesign->number_of_bedrooms),
                    "bathrooms"      => $this->formatNumber($homeDesign->number_of_bathrooms),
                    "garage_capacity"=> $this->formatNumber($homeDesign->garage_capacity), 
                 //   "no_of_exteriors" => $homeDesign->no_of_exteriors ?? '',
                    
                    "status" => $homeDesign->status->name ?? 'N/A',
                    "design_story" => $homeDesign->homeDesignStory->title ?? 'N/A',
                     "design_series" => $homeDesign->homeDesignSeries->title ?? 'N/A',
                ];
            });

            $pdf = PDF::loadView('pdf.home-designs', [
                'homeDesigns' => $homeDesigns,
                'exportDate' => now()->format('Y-m-d H:i:s')
            ])
                ->setOptions([
                    'isHtml5ParserEnabled' => true,
                    'isRemoteEnabled' => true,
                    'defaultFont' => 'DejaVu Sans',
                ]);

            return $pdf->download("$fileName.pdf");

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Export failed: ' . $e->getMessage()
            ], 500);
        }
    }


   public function formatNumber($value)
{
    if ($value === null || $value === '') {
        return '';
    }

    // If it's numeric and a whole number, remove decimals
    if (is_numeric($value) && floor($value) == $value) {
        return (int)$value;
    }

    // Otherwise, return with up to 2 decimal places (trim trailing zeros)
    return rtrim(rtrim(number_format((float)$value, 2, '.', ''), '0'), '.');
}
}

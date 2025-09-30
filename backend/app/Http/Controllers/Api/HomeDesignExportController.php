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
            $homeDesigns = HomeDesign::with(['status', 'homeDesignStory'])
                ->orderBy('name', 'asc')
                ->get();

            if ($request->type == "CSV") {
                return Excel::download(new HomeDesignExport($homeDesigns), "$fileName.csv");
            }

            // Format data for PDF
            $homeDesigns = $homeDesigns->map(function ($homeDesign) {
                return [
                    "name" => $homeDesign->name ?? '',
                    "design_code" => $homeDesign->design_code ?? '',
                    "product_type" => $homeDesign->product_type ?? '',
                    "square_footage" => $homeDesign->square_footage ?? '',
                    "bedrooms" => $homeDesign->number_of_bedrooms ?? '',
                    "bathrooms" => $homeDesign->number_of_bathrooms ?? '',
                    "garage_capacity" => $homeDesign->garage_capacity ?? '',
                    "starting_price" => $homeDesign->starting_price ? '$' . number_format($homeDesign->starting_price, 2) : 'N/A',
                    "end_price" => $homeDesign->end_price ? '$' . number_format($homeDesign->end_price, 2) : 'N/A',
                    "status" => $homeDesign->status->name ?? 'N/A',
                    "design_story" => $homeDesign->homeDesignStory->title ?? 'N/A',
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
}

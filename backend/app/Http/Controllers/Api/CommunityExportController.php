<?php

namespace App\Http\Controllers\Api;

use App\Exports\CommunityExport;
use App\Http\Controllers\Controller;
use App\Models\Tenant\Community;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use Barryvdh\DomPDF\Facade\Pdf;
class CommunityExportController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(Request $request)
    {
        $fileName = 'community-' . now()->format('d-m-y-h_i_s');

        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $communities = Community::applyFilters($request->all())
            ->paginateData($limit);

        if ($request->type == "CSV") {
            return Excel::download(new CommunityExport(
                $communities
            ), "$fileName.csv");
        }

        // Format data for PDF
        $communities = $communities->map(function ($community) {
            return [
                "name" => $community->name ?? '-',
                "price" => $community->starting_price ? '$' . number_format($community->starting_price, 2) : '-',
                "sales_agent" => $community?->salesAgent?->pluck('first_name')->implode(', ') ?? '-',               
                "model_home" => $community?->modelHomes?->pluck('name')->implode(', ') ?? '-',
                "home_designs" => $community?->homeDesigns?->pluck('name')->implode(', ') ?? '-',
                "contact_number" => $community->phone,
                "status" => ($community->record_status==1)? "Active" : "Inactive",
                "address" => $community->address,
                "city" => $community?->city?->name,
                "state" => $community?->state?->name,
                "country" => $community?->country?->name,
                "zip_code" => $community->zip_code,
                "nearby_landmarks" => $community->nearby_landmarks,
                "latitude" => $community->latitude,
                "longitude" => $community->longitude,
                "page_url" => $community->page_url,
                "description" => $community->description,
            ];
        });

        $pdf = PDF::loadView('pdf.communities', [
            'communities' => $communities,
            'exportDate' => now()->format('Y-m-d H:i:s')
        ])
            ->setOptions([
                'isHtml5ParserEnabled' => true,
                'isRemoteEnabled' => true,
                'defaultFont' => 'DejaVu Sans',
            ]);

        return $pdf->download("$fileName.pdf");
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Exports\CommunityExport;
use App\Http\Controllers\Controller;
use App\Models\Tenant\Community;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;

class CommunityExportController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(Request $request)
    {
        $fileName = 'community-' . now()->format('d-m-y-h_i_s');

        $communities = Community::latest()->get();

        return Excel::download(new CommunityExport(
            $communities
        ), "$fileName.csv");
    }
}

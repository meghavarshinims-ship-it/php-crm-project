<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Community;
use App\Models\Tenant\HomeDesign;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class DropdownController extends Controller
{
    /**
     * Get all communities for dropdown
     */
    public function communities(Request $request)
    {
        $communities = Cache::remember('dropdown_communities', 3600, function() {
            return Community::select('id', 'name')->orderBy('name')->get();
        });

        return apiResponse( 200, "Communities retrieved successfully", $communities);
    }

    /**
     * Get all home designs for dropdown
     */
    public function homeDesigns(Request $request)
    {
        $homeDesigns = Cache::remember('dropdown_home_designs', 3600, function() {
            return HomeDesign::select('id', 'name')->orderBy('name')->get();
        });

        return apiResponse( 200, "Home designs retrieved successfully", $homeDesigns);
    }
}

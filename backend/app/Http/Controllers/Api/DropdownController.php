<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\Community;
use App\Models\Tenant\HomeDesign;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use App\Models\Tenant\Employee;
use App\Models\Tenant\GalleryCategory;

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

    public function salesReps(Request $request)
    {
        $sales_rep = Cache::remember('sales_rep_dropdown', 3600, function() {
            return Employee::select('id', \DB::raw("Trim(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, ''))) as name"))
                ->orderByRaw("CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')) ASC")
                ->get();
        });

        return apiResponse( 200, "Home designs retrieved successfully", $sales_rep);
    }

    public function storiesOptions(Request $request)
    {
        $storiesOptions = [
            ['id' => 'one_story', 'name' => 'One Story'],
            ['id' => 'two_story', 'name' => 'Two Story'],
            ['id' => 'multi_level', 'name' => 'Multi Level'],
        ];

        return apiResponse( 200, "Stories retrieved successfully", $storiesOptions);
    }

    public function modelStatusOptions(Request $request)
    {
        $modelStatusOptions = [
            ['id' => 'open', 'name' => 'Open'],
            ['id' => 'under_construction', 'name' => 'Under Construction'],
            ['id' => 'closed', 'name' => 'Closed'],
            ['id' => 'coming_soon', 'name' => 'Coming Soon'],
        ];

        return apiResponse( 200, "Model status retrieved successfully", $modelStatusOptions);
    }

    public function gellaryCategories(Request $request, $type)
    {
        $categories = Cache::remember("gallery_categories_{$type}", 3600, function() use ($type) {
            $query = GalleryCategory::query();

            switch ($type) {
                case 'community':
                    $query->community();
                    break;

                case 'home_design':
                    $query->homeDesign();
                    break;

                case 'model_home':
                    $query->modelHome();
                    break;

                default:
                    return collect(); // empty collection if type invalid
            }

            return $query->select('id', 'name', 'image_size')->orderBy('name','asc')->get();
        });

        if ($categories->isEmpty()) {
            return apiResponse(404, "No categories found for type '{$type}'", []);
        }

        return apiResponse(200, "Gallery categories retrieved successfully", $categories);
    }


}

<?php

namespace App\Http\Controllers\Api;

use App\Enums\CommunityPlanStyleEnum;
use App\Enums\ContactHomeTypeEnum;
use App\Enums\PriorityEnum;
use App\Enums\SecondaryContactRealtionshipEnum;
use App\Helpers\ApiResponse;
use App\Http\Controllers\Controller;
use App\Http\Requests\RealtorRequest;
use App\Http\Requests\TagRequest;
use App\Http\Resources\CityResource;
use App\Http\Resources\CommunityResource;
use App\Http\Resources\CountryResource;
use App\Http\Resources\HomeDesignResource;
use App\Http\Resources\PriceRangeResource;
use App\Http\Resources\RealtorResource;
use App\Http\Resources\RegionResource;
use App\Http\Resources\SocialReferenceResource;
use App\Http\Resources\StateResource;
use App\Http\Resources\TagResource;
use App\Models\City;
use App\Models\Tenant\Community;
use App\Models\Country;
use App\Models\Tenant\HomeDesign;
use App\Models\Tenant\PriceRange;
use App\Models\Tenant\Realtor;
use App\Models\Tenant\Region;
use App\Models\Tenant\SocialReference;
use App\Models\State;
use App\Models\Tenant\Tag;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Helpers\DynamicTranslator;  

class CommonController extends Controller
{
    public function getPriceRanges(Request $request)
    {
        $priceRanges = PriceRange::select('id', 'range')
            ->orderByRaw("
                (REPLACE(
                    REPLACE(
                        REPLACE(TRIM(SUBSTRING_INDEX(`range`, '-', 1)), '$', ''),
                    ',', ''),
                ' ', '') + 0) ASC
            ")
            ->get();

        $data = PriceRangeResource::collection($priceRanges);

        return apiResponse(200, "Price Ranges retrived successfully", $data);
    }

    public function getRegions(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $regions = Region::paginate($limit);

        $data = RegionResource::collection($regions);

        return apiResponse(200, "Regions retrived successfully", $data);
    }

    public function getHomeDesigns(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $homeDesigns = HomeDesign::paginate($limit);

        $data = HomeDesignResource::collection($homeDesigns);

        return apiResponse(200, "Home Designs retrived successfully", $data);
    }

    public function getRealtors(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $realtors = Realtor::applyFilters($request->all())
            ->paginateData($limit);

        $data = RealtorResource::collection($realtors);

        return apiResponse(200, "Realtor retrived successfully", $data);
    }

    public function saveRealtors(RealtorRequest $request)
    {
        $realtor = Realtor::firstOrCreate($request->validated());

        $data = new RealtorResource($realtor);

        return apiResponse(200, "Realtor saved successfully", $data);
    }

    public function getCountries(Request $request)
    {
        $lang = $request->get('lang', 'en');

        $request->merge([
            'translation' => true,
            'lang' => $lang,
        ]);

        $countries = Country::select('id', 'name')->orderBy('name')->get();

        $data = CountryResource::collection($countries);

        DB::disconnect('mysql');

        return apiResponse(200, "Countries retrived successfully", $data);
    }

    public function getStates(Request $request, $country_id)
    {
        $lang = $request->get('lang', 'en');

        $request->merge([
            'translation' => true,
            'lang' => $lang,
        ]);
        $states = State::select('id', 'name')->where('country_id', $country_id)
            ->orderBy('name')
            ->get();

        $data = StateResource::collection($states);

        DB::disconnect('mysql');

        return apiResponse(200, "States retrived successfully", $data);
    }

    public function getCities(Request $request, $state_id)
    {
        $lang = $request->get('lang', 'en');

        $request->merge([
            'translation' => true,
            'lang' => $lang,
        ]);
        $cities = City::select('id', 'name')->where('state_id', $state_id)
            ->orderBy('name')
            ->get();

        $data = CityResource::collection($cities);

        DB::disconnect('mysql');

        return apiResponse(200, "Cities retrived successfully", $data);
    }

    public function getPlanStyles(Request $request)
    {
        $styles = collect(CommunityPlanStyleEnum::cases())
            ->map(fn($case) => $case->value);

        return apiResponse(200, "Community Plan Styles retrieved successfully", $styles);
    }

    public function getHomeStyles(Request $request)
    {
        $styles = collect(ContactHomeTypeEnum::cases())
            ->map(fn($case) => $case->value);

        return apiResponse(200, "Contact Home Styles retrieved successfully", $styles);
    }

    public function getRelationships(Request $request)
    {
        $lang = $request->get('lang', 'en');

        $request->merge([
            'translation' => true,
            'lang' => $lang,
        ]);

        $relationships = collect(SecondaryContactRealtionshipEnum::cases())
            ->mapWithKeys(function ($case) use ($lang) {
                return [
                    $case->value => DynamicTranslator::auto_translate($case->value, $lang)
                ];
            });

        return apiResponse(
            200,
            "Secondary Contact Relationships retrieved successfully",
            $relationships
        );
    }


    public function getPriorities(Request $request)
    {
        $styles = collect(PriorityEnum::cases())
            ->map(fn($case) => $case->value);

        return apiResponse(200, "Secondary Contact Relationships retrieved successfully", $styles);
    }

    public function getCollectionTypeForCommunityFiles(Request $request)
    {
        $collectionTypes = [
            "logo",
            "property_conditions_file",
            "community_terms_file",
            "ccnr",
            "hoa_budget",
        ];

        return apiResponse(200, "Collection type for community files retrieved successfully", $collectionTypes);
    }

    public function getSocialReferences(Request $request)
    {
        $socialReferences = SocialReference::orderBy('name')->get();

        $data = SocialReferenceResource::collection($socialReferences);

        return apiResponse(200, "Social References retrived successfully", $data);
    }

    public function getActivityLogs(Request $request)
    {
        $activityLogs = SocialReference::orderBy('name')->get();

        return apiResponse(200, "Activity Logs retrived successfully", $activityLogs);
    }

    public function getCommunity(Request $request)
    {
        $communities = Community::select('id', 'name')->get();
        return apiResponse(200, "Community retrived successfully", $communities);
    }
}

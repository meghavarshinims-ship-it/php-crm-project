<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Models\Tenant\ProductTypeCategory;
use App\Models\Tenant\Employee;
use App\Helpers\DynamicTranslator;

class CommunityResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
       
        return [
            "id" => $this->id,
            "name" => $translate
                ? DynamicTranslator::auto_translate($this->name, $lang)
                : $this->name,

            "marketing_name" => $this->marketing_name,
            "product_type_category" => $this->product_type_category_id
                ? explode(',', $this->product_type_category_id)
                : [],

            "video_url" => $this->getFirstMediaUrl('video'),
            "video_id" => $this->getMedia('video')->first()?->id,

            "home_price_range" => $this->home_price_range,
            "status_id" => $this->status_id,
            "price_range_id" => $this->price_range_id,
            "overview" => $this->overview,
            "description" => $this->description,
            "phone" => $this->phone,
            "fax" => $this->fax,
            "status_c" => $this->status_c,

            "sales_agent_id" => $this->sales_agent_id,
            "address" => $this->address,

            "country_id" => $this->country_id,
            "state_id" => $this->state_id,
            "city_id" => $this->city_id,
            "zip_code" => $this->zip_code,
            "region_id" => $this->region_id,

            "latitude" => $this->latitude,
            "longitude" => $this->longitude,

            "driving_directions" => $this->driving_directions,
            "key_selling_points" => $this->key_selling_points,
            "community_amenities" => $this->community_amenities,

            "hoa_company" => $this->hoa_company,
            "hoa_due" => $this->hoa_due,
            "hoa_coverage" => $this->hoa_coverage,
            "hoa_contact" => $this->hoa_contact,

            "nearest_school" => $this->nearest_school,
            "nearest_supermarket" => $this->nearest_supermarket,
            "hospitals" => $this->hospitals,

            "code" => $this->code,
            "highlights" => $this->highlights,
            "starting_price" => $this->starting_price,
            "page_url" => $this->page_url,

            "available_specs" => $this->available_specs,
            "nearby_landmarks" => $this->nearby_landmarks,
            "hoa_fees" => $this->hoa_fees,
            "available_lots" => $this->available_lots,
            "parks" => $this->parks,

            "plan_style" => $this->plan_style
                ? explode(',', $this->plan_style)
                : [],

            "logo" => $this->getImage("logo"),

            // ✅ Nested resources (translation-aware)
            "city" => new CityResource($this->city),
            "state" => new StateResource($this->state),
            "country" => new CountryResource($this->country),
            "region" => new RegionResource($this->region),
            "priceRange" => new PriceRangeResource($this->priceRange),
            "status" => new StatusResource($this->status),
            "productTypeCategory" => new ProductTypeCategoryResource($this->productTypeCategory),

            "homeDesigns" => HomeDesignResource::collection($this->homeDesigns),
            "otherCommunities" => OtherCommunityResource::collection($this->otherCommunities),
            "modelHomes" => ModelHomeResource::collection($this->modelHomes),
            "communityTypes" => CommunityTypeResource::collection($this->communityTypes),

            // ✅ salesAgent translated safely
            "salesAgent" => $this->sales_agent_id
                ? tap(
                    Employee::select('first_name', 'last_name')
                        ->find($this->sales_agent_id),
                    function ($agent) use ($translate, $lang) {
                        if ($agent && $translate) {
                            $agent->first_name = DynamicTranslator::auto_translate($agent->first_name, $lang);
                            $agent->last_name  = DynamicTranslator::auto_translate($agent->last_name, $lang);
                        }
                    }
                )?->only(['first_name', 'last_name'])
                : null,
        ];
    }
}

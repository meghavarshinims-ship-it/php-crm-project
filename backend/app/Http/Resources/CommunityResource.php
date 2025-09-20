<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CommunityResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            "id" => $this->id,
            "name" => $this->name,
            "marketing_name" => $this->marketing_name,
            "seo_keywords" => $this->seo_keywords,
            "product_type_category_id" => $this->product_type_category_id,
            "video_url" => $this->video_url,
            "plan_style" => $this->plan_style,
            "home_price_range" => $this->home_price_range,
            "status_id" => $this->status_id,
            "price_range_id" => $this->price_range_id,
            "overview" => $this->overview,
            "description" => $this->description,
            "phone" => $this->phone,
            "fax" => $this->fax,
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
            "property_tax_rate" => $this->property_tax_rate,
            "canonical_link" => $this->canonical_link,
            "property_conditions_description" => $this->property_conditions_description,
            "community_terms_description" => $this->community_terms_description,
            "code" => $this->code,
            "highlights" => $this->highlights,
            "starting_price" => $this->starting_price,
            "guarantee" => $this->guarantee,
            "eco_features" => $this->eco_features,
            "page_url" => $this->page_url,
            "logo" => $this->getImage("logo"),
            "property_conditions_file" => $this->getImage("property_conditions_file"),
            "community_terms_file" => $this->getImage("community_terms_file"),
            "ccnr" => $this->getImage("ccnr"),
            "hoa_budget" => $this->getImage("hoa_budget"),

            "city" => new CityResource(
                $this->city
            ),
            "country" => new CountryResource(
                $this->country
            ),
            "state" => new StateResource(
                $this->state
            ),
            "region" => new RegionResource(
                $this->region
            ),
            "priceRange" => new PriceRangeResource(
                $this->priceRange
            ),
            "status" => new StatusResource(
                $this->country
            ),
            "productTypeCategory" => new ProductTypeCategoryResource(
                $this->productTypeCategory
            ),
            
            "homeDesigns" => HomeDesignResource::collection(
                $this->homeDesigns
            ),
            "otherCommunities" => OtherCommunityResource::collection(
                $this->otherCommunities
            ),
            "modelHomes" => ModelHomeResource::collection(
                $this->modelHomes
            ),
            "communityTypes" => CommunityTypeResource::collection(
                $this->communityTypes
            ),
        ];
    }
}

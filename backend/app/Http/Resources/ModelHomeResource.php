<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ModelHomeResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            "id"                 => $this->id,
            "name"               => $this->name,
            "model_home_id"      => $this->model_home_id ?? null,
            "floor_plan"         => $this->floor_plan ?? null,
            "community_id"       => $this->community_id,
            "model_status"       => $this->model_status,
            "status"             => $this->status,

            "design_id"          => $this->design_id,
            "visiting_hours"     => $this->visiting_hours ? json_decode($this->visiting_hours) : null,
            "sales_rep_id"       => $this->sales_rep_id,

            "marketing_description" => $this->marketing_description,
            "virtual_tour_url"      => $this->virtual_tour_url,
            "video_url"             => $this->video_url,

            "home_address"       => $this->home_address,
            "region"             => $this->region,
            "latitude"           => $this->latitude,
            "longitude"          => $this->longitude,

            "area_sqft"          => $this->area_sqft,
            "bedrooms"           => $this->bedrooms,
            "bathrooms"          => $this->bathrooms,
            "garage_capacity"    => $this->garage_capacity,
            "stories"            => $this->stories,
            "lot_size"           => $this->lot_size,

            "banner"             => $this->getImage("banner"),
            "elevation"          => $this->getImage("elevation"),
            "floor_plan_image"   => $this->getImage("floor_plan"),
            "photos"             => $this->getImage("photos"),
            "interior"           => $this->getImage("interior"),

            "city_id"            => $this->city_id,
            "state_id"            => $this->state_id,
            "country_id"            => $this->country_id,
            "zip_code"            => $this->zip_code,

            "city" => new CityResource(
                $this->city
            ),
            "country" => new CountryResource(
                $this->country
            ),
            "state" => new StateResource(
                $this->state
            ),
            "homeDesign" => new HomeDesignResource(
                $this->homeDesign
            ),
            "community" => new CommunityResource(
                $this->community
            ),
            "region" => new RegionResource(
                $this->region
            ),

        ];
    }
}

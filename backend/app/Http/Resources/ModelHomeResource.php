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
            "id"              => $this->id,
            "name"            => $this->name,
            "mode_home_id"    => $this->mode_home_id,
            "floor_plan"      => $this->floor_plan,
            "community"       => $this->community,
            "status"          => $this->status,

            "home_address"    => $this->home_address,
            "region"          => $this->region,
            "latitude"        => $this->latitude,
            "longitude"       => $this->longitude,

            "area_sqft"       => $this->area_sqft,
            "bedrooms"        => $this->bedrooms,
            "bathrooms"       => $this->bathrooms,
            "garage_capacity" => $this->garage_capacity,
            "stories"         => $this->stories,
            "lot_size"        => $this->lot_size,

            "banner" => $this->getImage("banner"),
            "elevation" => $this->getImage("elevation"),
            "floor_plan" => $this->getImage("floor_plan"),
            "photos" => $this->getImage("photos"),
            "interior" => $this->getImage("interior"),
        ];
    }
}

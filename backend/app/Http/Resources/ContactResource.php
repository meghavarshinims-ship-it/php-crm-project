<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ContactResource extends JsonResource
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
            "first_name" => $this->first_name,
            "last_name" => $this->last_name,
            "gender" => $this->gender,
            "nick_name" => $this->nick_name,
            "email" => $this->email,
            "phone_no" => $this->phone_no,
            "home_phone_no" => $this->home_phone_no,
            "address" => $this->address,
            "office_no" => $this->office_no,
            "city_id" => $this->city_id,
            "country_id" => $this->country_id,
            "state_id" => $this->state_id,
            "zip_code" => $this->zip_code,
            "price_range_id" => $this->price_range_id,
            "financial_fit" => $this->financial_fit,
            "profile" => $this->profile,
            "status" => $this->status,
            "sell_through" => $this->sell_through,
            "lease_through" => $this->lease_through,

            "secondaryContact" => new SecondaryContactResource(
                $this->secondaryContact
            ),
            "realtorInfo" => new RealtorInfoResource(
                $this->realtorInfo
            ),
            "city" => new CityResource(
                $this->city
            ),
            "country" => new CountryResource(
                $this->country
            ),
            "state" => new StateResource(
                $this->state
            ),
            "priceRange" => new PriceRangeResource(
                $this->priceRange
            ),
            'cities' => CityResource::collection(
                $this->cities
            ),
            'tags' => TagResource::collection(
                $this->tags
            ),
            "communities" => CommunityResource::collection(
                $this->communities
            ),
            "regions" => RegionResource::collection(
                $this->regions
            ),
            "homeDesigns" => HomeDesignResource::collection(
                $this->homeDesigns
            )
        ];
    }
}

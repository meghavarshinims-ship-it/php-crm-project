<?php

namespace App\Http\Resources;

use App\Models\BusinessRegion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\DB;

class TenantCompanyResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $businessRegionIds = DB::connection('tenant')
            ->table('company_business_region')
            ->where('company_id', $this->id) // UUID
            ->pluck('business_region_id');

        $businessRegions = BusinessRegion::whereIn('id', $businessRegionIds)->get();

        return [
            "id" => $this->id,
            "company_id" => $this->company_id,
            "name" => $this->name,
            "email" => $this->email,
            "phone" => $this->phone,
            "address" => $this->address,
            "logo" => $this->logo,
            "friendly_business_name" => $this->friendly_business_name,
            "business_website" => $this->business_website,
            "business_niche" => $this->business_niche,
            "country_id" => $this->country_id,
            "state_id" => $this->state_id,
            "city_id" => $this->city_id,
            "timezone_id" => $this->timezone_id,
            "zip_code" => $this->zip_code,
            "first_name" => $this->first_name,
            "last_name" => $this->last_name,
            "representative_email" => $this->representative_email,
            "job_position" => $this->job_position,
            // "phone_no_country_code" => $this->phone_no_country_code,
            "business_type_id" => $this->business_type_id,
            "business_industry_id" => $this->business_industry_id,
            "business_registration_type_id" => $this->business_registration_type_id,
            "business_registration_no" => $this->business_registration_no,
            "is_business_not_registered" => $this->is_business_not_registered,
            "country_code" => $this->country_code,

            "city" => new CityResource(
                $this->city
            ),
            "country" => new CountryResource(
                $this->country
            ),
            "state" => new StateResource(
                $this->state
            ),
            "timezone" => new TimezoneResource(
                $this->timezone
            ),
            "masterCompany" => new MasterCompanyResource(
                $this->masterCompany
            ),
            "businessType" => new BusinessTypeResource(
                $this->businessType
            ),
            "businessIndustry" => new BusinessIndustryResource(
                $this->businessIndustry
            ),
            "businessRegistrationType" => new BusinessRegistrationTypeResource(
                $this->businessRegistrationType
            ),
            "businessRegions" => BusinessRegionResource::collection($businessRegions),
        ];
    }
}

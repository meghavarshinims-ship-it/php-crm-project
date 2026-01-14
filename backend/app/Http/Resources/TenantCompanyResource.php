<?php

namespace App\Http\Resources;

use App\Models\BusinessRegion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\DB;
use App\Helpers\DynamicTranslator;

class TenantCompanyResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
         $view = $request->get('view', 'detail');
        
        $businessRegionIds = DB::connection('tenant')
            ->table('company_business_region')
            ->where('company_id', $this->id) // UUID
            ->pluck('business_region_id');

        $businessRegions = BusinessRegion::whereIn('id', $businessRegionIds)->get();
        if($view=='bussinessprofilelist'){
              return [
            "id" => $this->id,
            "company_id" => $this->company_id,
            "name" => $this->name ? DynamicTranslator::auto_translate($this->name, $lang) : '',
            "email" => $this->email,
            "phone" => $this->phone,
            "address" => $this->address ? DynamicTranslator::auto_translate($this->address, $lang) : '',
            "logo" => $this->logo,
            "favicon" => $this->favicon,
            // "friendly_business_name" => $this->friendly_business_name ? DynamicTranslator::auto_translate($this->friendly_business_name, $lang) : '',
            "business_website" => $this->business_website,
            // "business_niche" => $this->business_niche ? DynamicTranslator::auto_translate($this->business_niche, $lang) : '',
            "country_id" => $this->country_id,
            "state_id" => $this->state_id,
            "city_id" => $this->city_id,
            "timezone_id" => $this->timezone_id,
            "zip_code" => $this->zip_code,
            "first_name" => $this->first_name ? DynamicTranslator::auto_translate($this->first_name, $lang) : '',
            "last_name" => $this->last_name ? DynamicTranslator::auto_translate($this->last_name, $lang) : '',
            "representative_email" => $this->representative_email,
            // "job_position" => $this->job_position ? DynamicTranslator::auto_translate($this->job_position, $lang) : '',
            // "business_type_id" => $this->business_type_id,
            // "business_industry_id" => $this->business_industry_id,
            // "business_registration_type_id" => $this->business_registration_type_id,
            // "business_registration_no" => $this->business_registration_no,
            // "is_business_not_registered" => $this->is_business_not_registered,
            // "country_code" => $this->country_code,

            "city" => $this->whenLoaded('city', function () use ($lang) {
                return new CityResource($this->city, $lang);
            }),
            
            "country" => $this->whenLoaded('country', function () use ($lang) {
                return new CountryResource($this->country, $lang);
            }),
            
            "state" => $this->whenLoaded('state', function () use ($lang) {
                return new StateResource($this->state, $lang);
            }),
            
            "timezone" => $this->whenLoaded('timezone', function () use ($lang) {
                return new TimezoneResource($this->timezone, $lang);
            }),
            
            "masterCompany" => $this->whenLoaded('masterCompany', function () use ($lang) {
                return new MasterCompanyResource($this->masterCompany, $lang);
            }),
            
            "businessType" => $this->whenLoaded('businessType', function () use ($lang) {
                return new BusinessTypeResource($this->businessType, $lang);
            }),
            
            "businessIndustry" => $this->whenLoaded('businessIndustry', function () use ($lang) {
                return new BusinessIndustryResource($this->businessIndustry, $lang);
            }),
            
            "businessRegistrationType" => $this->whenLoaded('businessRegistrationType', function () use ($lang) {
                return new BusinessRegistrationTypeResource($this->businessRegistrationType, $lang);
            }),
            
            "businessRegions" => BusinessRegionResource::collection($businessRegions, $lang),
        ];
        }

        return [
            "id" => $this->id,
            "company_id" => $this->company_id,
            "name" => $this->name ? DynamicTranslator::auto_translate($this->name, $lang) : '',
            "email" => $this->email,
            "phone" => $this->phone,
            "address" => $this->address ? DynamicTranslator::auto_translate($this->address, $lang) : '',
            "logo" => $this->logo,
            "favicon" => $this->favicon,
            "friendly_business_name" => $this->friendly_business_name ? DynamicTranslator::auto_translate($this->friendly_business_name, $lang) : '',
            "business_website" => $this->business_website,
            "business_niche" => $this->business_niche ? DynamicTranslator::auto_translate($this->business_niche, $lang) : '',
            "country_id" => $this->country_id,
            "state_id" => $this->state_id,
            "city_id" => $this->city_id,
            "timezone_id" => $this->timezone_id,
            "zip_code" => $this->zip_code,
            "first_name" => $this->first_name ? DynamicTranslator::auto_translate($this->first_name, $lang) : '',
            "last_name" => $this->last_name ? DynamicTranslator::auto_translate($this->last_name, $lang) : '',
            "representative_email" => $this->representative_email,
            "job_position" => $this->job_position ? DynamicTranslator::auto_translate($this->job_position, $lang) : '',
            "business_type_id" => $this->business_type_id,
            "business_industry_id" => $this->business_industry_id,
            "business_registration_type_id" => $this->business_registration_type_id,
            "business_registration_no" => $this->business_registration_no,
            "is_business_not_registered" => $this->is_business_not_registered,
            "country_code" => $this->country_code,

            "city" => $this->whenLoaded('city', function () use ($lang) {
                return new CityResource($this->city, $lang);
            }),
            
            "country" => $this->whenLoaded('country', function () use ($lang) {
                return new CountryResource($this->country, $lang);
            }),
            
            "state" => $this->whenLoaded('state', function () use ($lang) {
                return new StateResource($this->state, $lang);
            }),
            
            "timezone" => $this->whenLoaded('timezone', function () use ($lang) {
                return new TimezoneResource($this->timezone, $lang);
            }),
            
            "masterCompany" => $this->whenLoaded('masterCompany', function () use ($lang) {
                return new MasterCompanyResource($this->masterCompany, $lang);
            }),
            
            "businessType" => $this->whenLoaded('businessType', function () use ($lang) {
                return new BusinessTypeResource($this->businessType, $lang);
            }),
            
            "businessIndustry" => $this->whenLoaded('businessIndustry', function () use ($lang) {
                return new BusinessIndustryResource($this->businessIndustry, $lang);
            }),
            
            "businessRegistrationType" => $this->whenLoaded('businessRegistrationType', function () use ($lang) {
                return new BusinessRegistrationTypeResource($this->businessRegistrationType, $lang);
            }),
            
            "businessRegions" => BusinessRegionResource::collection($businessRegions, $lang),
        ];
    }
}
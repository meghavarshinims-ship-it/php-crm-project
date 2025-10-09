<?php

namespace App\Http\Requests;

use App\Enums\CommunityPlanStyleEnum;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CommunityRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

       protected function prepareForValidation()
    {
        $optionalFields = ['sales_agent_id', 'country_id', 'state_id', 'city_id'];
        foreach ($optionalFields as $field) {
            if (!$this->has($field) || $this->input($field) === '') {
                $this->merge([$field => null]);
            }
        }


    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $rules = [
            "name" => ["required", Rule::unique("tenant.communities", "name")->whereNull("deleted_at")],
            //"status_id" => ["required", Rule::exists("tenant.statuses", "id")],
            "status_id" => ["nullable"],
            "marketing_name" => ["nullable", "max:255"],
            "seo_keywords" => ["nullable"],
            "product_type_category_id" => ["nullable", Rule::exists("tenant.product_type_categories", "id")],
            "video_url" => ["nullable"],
            "nearby_landmarks" => ["nullable", "string"],
            "hoa_fees" => ["nullable", "numeric", "min:0"],
            "available_lots" => ["nullable", "integer", "min:0"],
             "status_c" => ["nullable", "integer"],
            "parks" => ["nullable", "string"],
            'video_url' => 'nullable|file|mimes:mp4,mov,avi,wmv|max:51200',
            "plan_style" => [
                "nullable",
                "string"
               /* Rule::in([
                    CommunityPlanStyleEnum::PLAN_STYLE_ESTATE_HOME,
                    CommunityPlanStyleEnum::PLAN_STYLE_TOWNHOMES,
                    CommunityPlanStyleEnum::PLAN_STYLE_CONDOS,
                    CommunityPlanStyleEnum::PLAN_STYLE_LOFTS,
                    CommunityPlanStyleEnum::PLAN_STYLE_VILAS,
                    CommunityPlanStyleEnum::PLAN_STYLE_CASITAS,
                    CommunityPlanStyleEnum::PLAN_STYLE_COTTAGES,
                    CommunityPlanStyleEnum::PLAN_STYLE_COLLECTIONS,
                    CommunityPlanStyleEnum::PLAN_STYLE_GARDENS,
                ])*/
            ],
            // "home_price_range" => ["nullable"],
            "price_range_id" => ["nullable", Rule::exists("tenant.price_ranges", "id")],
            "overview" => ["nullable"],
            "description" => ["nullable"],
            "phone" => ["nullable"],
            "fax" => ["nullable"],
            "address" => ["nullable"],
            "sales_agent_id" => ["nullable"],
            "city_id" => ["nullable", Rule::exists("cities", "id")],
            "country_id" => ["nullable", Rule::exists("countries", "id")],
            "state_id" => ["nullable", Rule::exists("states", "id")],
            "zip_code" => ["nullable", "string", "max:30"],
            "region_id" => ["nullable", Rule::exists("tenant.regions", "id")],
            "latitude" => ["nullable"],
            "longitude" => ["nullable"],
            "driving_directions" => ["nullable"],
            "key_selling_points" => ["nullable"],
            "community_amenities" => ["nullable"],
            "hoa_company" => ["nullable"],
            "hoa_due" => ["nullable"],
            "hoa_coverage" => ["nullable"],
            "hoa_contact" => ["nullable"],
            "nearest_school" => ["nullable"],
            "nearest_supermarket" => ["nullable"],
            "hospitals" => ["nullable"],
            "property_tax_rate" => ["nullable"],
            "canonical_link" => ["nullable"],
            "property_conditions_description" => ["nullable"],
            "community_terms_description" => ["nullable"],

            'other_communities' => ["nullable", "array"],
            'other_communities.*' => ["nullable", Rule::exists("tenant.communities", "id")],

            'home_designs' => ["nullable", "array"],
            'home_designs.*' => ["nullable", Rule::exists("tenant.home_designs", "id")],

            'model_homes' => ["nullable", "array"],
            'model_homes.*' => ["integer", Rule::exists("tenant.model_homes", "id")],

            'community_types' => ["nullable", "array"],
            'community_types.*' => ["nullable", Rule::exists("tenant.community_types", "id")],
            'code' => ['nullable', 'string', 'max:255'],
            'highlights' => ['nullable', 'string', 'max:255'],
            'starting_price' => ['nullable', 'string', 'max:255'],
            'guarantee' => ['nullable', 'string'],
            'eco_features' => ['nullable', 'string'],
            'page_url' => ['nullable', 'url', 'max:255'],
        ];

        if ($this->isMethod('POST')) {
            $rules['logo'] = [
                'nullable',
                'file',
                'mimes:jpg,png',
                'max:2048'
            ];
            $rules['ccnr'] = ['nullable', 'file', 'max:2048'];
            $rules['hoa_budget'] = ['nullable', 'file', 'max:2048'];
            $rules["property_conditions_file"] = ["nullable", "file", "max:2048"];
            $rules["community_terms_file"] = ["nullable", "file", "max:2048"];
        }

        if ($this->isMethod('PUT')) {
            $rules['name'] = [
                'required',
                Rule::unique('tenant.communities', "name")
                    ->whereNull("deleted_at")
                    ->ignore($this->route('community')->id),
            ];
        }

  

 

        return $rules;
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $propertyDescription = $this->input('property_conditions_description');
            $propertyFile = $this->file('property_conditions_file');

            if (!empty($propertyDescription) && $propertyFile) {
                $validator->errors()->add('property_conditions_file', 'You can only provide either property_conditions_description or property_conditions_file, not both.');
            }

            $communityDescription = $this->input('community_terms_description');
            $communityFile = $this->file('community_terms_file');

            if (!empty($communityDescription) && $communityFile) {
                $validator->errors()->add('community_terms_file', 'You can only provide either community_terms_description or community_terms_file, not both.');
            }
        });
    }

    public function getCommunityPayload()
    {
        return collect($this->validated())
            ->except([
                "property_conditions_file",
                "community_terms_file",
                "logo",
                "ccnr",
                "hoa_budget",
                "other_communities",
                "home_designs",
                "model_homes",
                "community_types",
                
            ])
            ->toArray();
    }
}

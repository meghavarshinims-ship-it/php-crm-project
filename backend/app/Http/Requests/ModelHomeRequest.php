<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ModelHomeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            "model_home_id"       => ["nullable", "alpha_num"],
            "floor_plan"          => ["nullable"],
            "community_id"        => ["nullable", "integer", "exists:tenant.communities,id"],
            "model_status"        => ["nullable", Rule::in(['open','under_construction','closed','coming_soon'])],
            "status"              => ["nullable", Rule::in(['active','inactive'])],
            "design_id"           => ["nullable", "integer"],
            "visiting_hours"      => ["nullable", "json"],
            "sales_rep_id"        => ["nullable", "integer", "exists:tenant.employees,id"],
            "marketing_description" => ["nullable", "string"],
            "virtual_tour_url"    => ["nullable", "url"],
            "video_url"           => ["nullable", "url"],

            "home_address"        => ["nullable", "string"],
            "region"              => ["nullable", "string"],
            "latitude"            => ["nullable", "numeric"],
            "longitude"           => ["nullable", "numeric"],
            "area_sqft"           => ["nullable", "numeric"],
            "bedrooms"            => ["nullable", "integer"],
            "bathrooms"           => ["nullable", "integer"],
            "garage_capacity"     => ["nullable", "integer"],
            "stories"             => ["nullable", Rule::in(['one_story','two_story', 'multi_level'])],
            "lot_size"            => ["nullable", "numeric"],

            'city_id'      => 'nullable|exists:cities,id',
            'state_id'     => 'nullable|exists:states,id',
            'country_id'   => 'nullable|exists:countries,id',
            'zip_code'     => 'nullable|string|max:20',
        ];

        // For POST (create)
        if ($this->isMethod('post')) {
            $rules['name'] = [
                "required",
                Rule::unique("tenant.model_homes", "name")->whereNull("deleted_at"),
            ];

            $rules['banner']     = ['nullable', 'file', 'mimes:jpg,png,jpeg', 'max:2048'];
            $rules['elevation']  = ['nullable', 'file', 'mimes:jpg,png,jpeg', 'max:2048'];
            $rules['floor_plan'] = ['nullable', 'file', 'mimes:jpg,png,jpeg', 'max:2048'];
            $rules['photos']     = ['nullable', 'file', 'mimes:jpg,png,jpeg', 'max:2048'];
            $rules['interior']   = ['nullable', 'file', 'mimes:jpg,png,jpeg', 'max:2048'];
        }

        // For PUT/PATCH (update)
        if ($this->isMethod('put') || $this->isMethod('patch')) {
            $modelHome = $this->route('model_home');

            $rules['name'] = [
                'sometimes', // only validate if present
                'required',
                Rule::unique('tenant.model_homes', 'name')
                    ->whereNull("deleted_at")
                    ->ignore($modelHome?->id),
            ];
        }

        return $rules;
    }
}

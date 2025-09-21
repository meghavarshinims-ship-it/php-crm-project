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
            "model_home_id" => ["nullable"],
            "floor_plan" => ["nullable"],
            "community" => ["nullable"],
            "status" => ["nullable"],
            "home_address" => ["nullable"],
            "region" => ["nullable"],
            "latitude" => ["nullable"],
            "longitude" => ["nullable"],
            "area_sqft" => ["nullable"],
            "bedrooms" => ["nullable"],
            "bathrooms" => ["nullable"],
            "garage_capacity" => ["nullable"],
            "stories" => ["nullable"],
            "lot_size" => ["nullable"],
        ];

        // For POST (create)
        if ($this->isMethod('post')) {
            $rules['name'] = [
                "required",
                Rule::unique("tenant.model_homes", "name")->whereNull("deleted_at"),
            ];

            $rules['banner'] = ['nullable', 'file', 'mimes:jpg,png', 'max:2048'];
            $rules['elevation'] = ['nullable', 'file', 'max:2048'];
            $rules['floor_plan'] = ['nullable', 'file', 'max:2048'];
            $rules["photos"] = ["nullable", "file", "max:2048"];
            $rules["interior"] = ["nullable", "file", "max:2048"];
        }

        // For PUT/PATCH (update)
        if ($this->isMethod('put') || $this->isMethod('patch')) {
            $modelHome = $this->route('model_home');

            $rules['name'] = [
                'sometimes', // only validate if field is present
                'required',
                Rule::unique('tenant.model_homes', 'name')
                    ->whereNull("deleted_at")
                    ->ignore($modelHome?->id),
            ];
        }

        return $rules;
    }
}

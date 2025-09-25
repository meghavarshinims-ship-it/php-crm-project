<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class HomeDesignRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            "name" => ["required", Rule::unique("tenant.home_designs", "name")->whereNull("deleted_at")],
            "design_code" => ["nullable", "string", "max:255"],
            "product_type" => ["nullable", Rule::exists("tenant.product_type_categories", "id")],
            "status_id" => ["nullable", Rule::exists("tenant.statuses", "id")],
            "square_footage" => ["nullable", "numeric", "min:0"],
            "number_of_bedrooms" => ["nullable", "numeric", "min:0"],
            "number_of_bathrooms" => ["nullable", "numeric", "min:0"],
            "garage_capacity" => ["nullable", "integer", "min:0"],
            "home_design_story_id" => ["nullable", Rule::exists("tenant.home_design_stories", "id")],
            "starting_price" => ["nullable", "numeric", "min:0"],
            "end_price" => ["nullable", "numeric", "min:0"],
            "plan_description" => ["nullable", "string"],
            "virtual_walkthrough" => ["nullable", "url", "max:255"],
            "video_url" => ["nullable", "url", "max:255"],
            "communities_available_in" => ["nullable", "array"],

            'communities' => ['nullable', 'array'],
            'communities.*' => ['nullable', Rule::exists("tenant.communities", "id")],
        ];

        if ($this->isMethod('POST')) {
            $rules['brochure'] = ['nullable', 'file', 'max:2048'];
        }

        if ($this->isMethod('PUT')) {
            $rules['name'] = [
                'required',
                Rule::unique('tenant.home_designs', "name")
                    ->whereNull("deleted_at")
                    ->ignore($this->route('home_design')->id),
            ];
        }

        return $rules;
    }

    // ADD THIS METHOD TO FIX THE ARRAY ISSUE
    protected function prepareForValidation()
    {
        // Handle communities array when sent as JSON string
        if ($this->has('communities') && is_string($this->communities)) {
            $communities = json_decode($this->communities, true);
            $this->merge([
                'communities' => is_array($communities) ? $communities : []
            ]);
        }

        // Ensure communities is always an array
        if (!$this->has('communities') || !is_array($this->communities)) {
            $this->merge(['communities' => []]);
        }
    }

    public function getHomeDesignPayload()
    {
        return collect($this->validated())
            ->except([
                "brochure",
                "communities",
            ])
            ->toArray();
    }
}

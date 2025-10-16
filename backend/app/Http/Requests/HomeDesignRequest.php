<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Models\Tenant\HomeDesign;
use Illuminate\Support\Facades\DB;

class HomeDesignRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // For API resource routes, use the homeDesign parameter from model binding
        $id = $this->route('home_design')?->id ?? $this->route('id');

        $rules = [
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('tenant.home_designs', 'name')
                    ->whereNull('deleted_at')
                    ->ignore($id),
            ],
            "design_code" => ["nullable", "string", "max:255"],
            "product_type" => ["nullable", Rule::exists("tenant.product_type_categories", "id")],
            "status_id" => ["nullable", Rule::exists("tenant.home_design_status", "id")],
            "square_footage" => ["nullable", "numeric", "min:0"],
            "number_of_bedrooms" => ["nullable", "numeric", "min:0"],
            "number_of_bathrooms" => ["nullable", "numeric", "min:0"],
            "no_of_exteriors" => ["nullable", "numeric", "min:0"],
            "garage_capacity" => ["nullable", "integer", "min:0"],
            "home_design_story_id" => ["nullable", Rule::exists("tenant.home_design_stories", "id")],
            "home_design_series_id" => ["nullable", Rule::exists("tenant.home_design_series", "id")],
            "starting_price" => ["nullable", "numeric", "min:0"],
            "end_price" => ["nullable", "numeric", "min:0"],
            "plan_description" => ["nullable", "string"],
            "virtual_walkthrough" => ["nullable", "string", "max:255", "regex:/^https?:\/\/[^\s]+$/i"],
            "video_url" => ["nullable", "string", "max:255", "regex:/^https?:\/\/[^\s]+$/i"],
            "communities" => ["nullable", "array"],
            "communities.*" => ["nullable", Rule::exists("tenant.communities", "id")],
            "brochure" => ["nullable", "file", "max:2048"], // Allow for both create and update
        ];

        return $rules;
    }

    protected function prepareForValidation()
    {
        // Handle communities as JSON string or array
        if ($this->has('communities')) {
            if (is_string($this->communities)) {
                $communities = json_decode($this->communities, true);
                $this->merge([
                    'communities' => is_array($communities) ? $communities : []
                ]);
            }
        } else {
            $this->merge(['communities' => []]);
        }

        // Auto-generate design code only for POST requests (new records)
       /* if (($this->isMethod('POST') || $this->isMethod('PUT')) && $this->has('name')) {
            $generatedCode = $this->generateDesignCode();
            $this->merge(['design_code' => $generatedCode]);
        }*/
    }

    /**
     * Generate unique design code in format: GAS250023
     */
    private function generateDesignCode(): string
    {
        $name = trim($this->name);
        $firstTwo = strtoupper(substr($name, 0, 2));
        $lastLetter = strtoupper(substr($name, -1));
        $namePart = $firstTwo . $lastLetter;
        $yearPart = date('y');
        $nextId = $this->getNextAutoIncrementId();
        $idPart = str_pad($nextId, 4, '0', STR_PAD_LEFT);

        return "{$namePart}{$yearPart}{$idPart}";
    }

    /**
     * Get next auto-increment ID from database
     */
    private function getNextAutoIncrementId(): int
    {
        $statement = DB::select("SHOW TABLE STATUS LIKE 'tenant.home_designs'");
        if (!empty($statement)) {
            return $statement[0]->Auto_increment;
        }
        $maxId = HomeDesign::max('id');
        return $maxId ? $maxId + 1 : 1;
    }

    /**
     * Prepare payload without file & communities
     */
    public function getHomeDesignPayload()
    {
        return collect($this->validated())
            ->except(['brochure', 'communities'])
            ->toArray();
    }
}

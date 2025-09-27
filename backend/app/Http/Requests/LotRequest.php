<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LotRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            "lot_number" => ["required", "max:255"],
            "community_id" => ["required", Rule::exists("tenant.communities", "id")],
            "home_design_id" => ["nullable", Rule::exists("tenant.home_designs", "id")],
            "phase" => ["nullable"],
            "lot_status_id" => ["required", Rule::exists("tenant.lot_statuses", "id")],
            "address" => ["nullable", "max:255"],
            "lot_size" => ["nullable", "numeric", "min:0"],
            "lot_size_acres" => ["nullable", "numeric", "min:0"],
            "lot_facing" => ["nullable", Rule::in(['north', 'south', 'east', 'west'])],
            "bedrooms" => ["nullable", "numeric", "min:0"],
            "bathrooms" => ["nullable", "numeric", "min:0"],
            "garage_capacity" => ["nullable", "numeric", "min:0"],
            "home_design_story_id" => ["nullable", Rule::exists("tenant.home_design_stories", "id")],
            "base_price" => ["nullable", "numeric", "min:0"],
            "lot_premium_price" => ["nullable", "numeric", "min:0"],
            "total_price" => ["nullable", "numeric", "min:0"],
            "reservation_fee" => ["nullable", "numeric", "min:0"],
            "hoa_fees" => ["nullable", "numeric", "min:0"],
            "buyer_id" => ["nullable", Rule::exists("tenant.contacts", "id")],
            "sales_agent_id" => ["nullable", Rule::exists("tenant.employees", "id")],
            "contract_date" => ["nullable", "date"],
            "closing_date" => ["nullable", "date", "after_or_equal:contract_date"],
            "is_qmi" => ["nullable"],
        ];

        // For POST - unique lot number per community
        if ($this->isMethod('POST')) {
            $rules['lot_number'] = [
                'required',
                'max:255',
                Rule::unique('tenant.lots', 'lot_number')
                    ->where('community_id', $this->community_id)
                    ->whereNull('deleted_at')
            ];
        }

        // For PUT - unique lot number per community, ignoring current lot
        if ($this->isMethod('PUT')) {
            $rules['lot_number'] = [
                'required',
                'max:255',
                Rule::unique('tenant.lots', 'lot_number')
                    ->where('community_id', $this->community_id)
                    ->whereNull('deleted_at')
                    ->ignore($this->route('lot')->id)
            ];
        }

        return $rules;
    }
    public function messages()
    {
        return [
            'lot_number.unique' => 'This lot number already exists for the selected community.',
        ];
    }
}
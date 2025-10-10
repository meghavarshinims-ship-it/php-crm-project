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
        // Detect if bulk (lots array) or single request
        $isBulk = $this->has('lots') && is_array($this->lots);

        // If bulk, apply rules for each lot in lots.*
        if ($isBulk) {
            return [
                'lots' => ['required', 'array', 'min:1'],
                'lots.*.lot_number' => [
                    'required',
                    'max:255',
                    Rule::unique('tenant.lots', 'lot_number')
                        ->where(fn ($query) => $query
                            ->where('community_id', $this->input('lots.*.community_id'))
                            ->whereNull('deleted_at')
                        )
                ],
                'lots.*.community_id' => ['required', Rule::exists("tenant.communities", "id")],
                'lots.*.home_design_id' => ['nullable', Rule::exists("tenant.home_designs", "id")],
                'lots.*.phase' => ['nullable'],
                'lots.*.lot_status_id' => ['required', Rule::exists("tenant.lot_statuses", "id")],
                'lots.*.address' => ['nullable', 'max:255'],
                'lots.*.lot_size' => ['nullable', 'numeric', 'min:0'],
                'lots.*.lot_size_acres' => ['nullable', 'numeric', 'min:0'],
                'lots.*.lot_facing' => ['nullable', Rule::in(['north', 'south', 'east', 'west'])],
                'lots.*.bedrooms' => ['nullable', 'numeric', 'min:0'],
                'lots.*.bathrooms' => ['nullable', 'numeric', 'min:0'],
                'lots.*.garage_capacity' => ['nullable', 'numeric', 'min:0'],
                'lots.*.home_design_story_id' => ['nullable', Rule::exists("tenant.home_design_stories", "id")],
                'lots.*.base_price' => ['nullable', 'numeric', 'min:0'],
                'lots.*.lot_premium_price' => ['nullable', 'numeric', 'min:0'],
                'lots.*.total_price' => ['nullable', 'numeric', 'min:0'],
                'lots.*.reservation_fee' => ['nullable', 'numeric', 'min:0'],
                'lots.*.hoa_fees' => ['nullable', 'numeric', 'min:0'],
                'lots.*.buyer_id' => ['nullable', Rule::exists("tenant.contacts", "id")],
                'lots.*.sales_agent_id' => ['nullable', Rule::exists("tenant.employees", "id")],
                'lots.*.contract_date' => ['nullable', 'date'],
                'lots.*.closing_date' => ['nullable', 'date', 'after_or_equal:lots.*.contract_date'],
                'lots.*.is_qmi' => ['nullable'],
                'lots.*.visiting_hours' => ['nullable'],
                'lots.*.marketing_description' => ['nullable'],
                'lots.*.virtual_tour_url' => ['nullable'],
                'lots.*.video_url' => ['nullable'],
                'lots.*.is_model_home' => ['nullable'],
            ];
        }

        // ✅ Fallback to single lot validation (your original rules)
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
            "visiting_hours" => ['nullable'],
            "marketing_description" => ['nullable'],
            "virtual_tour_url" => ['nullable'],
            "video_url" => ['nullable'],
            "is_model_home" => ['nullable'],
        ];

        if ($this->isMethod('POST')) {
            $rules['lot_number'][] = Rule::unique('tenant.lots', 'lot_number')
                ->where('community_id', $this->community_id)
                ->whereNull('deleted_at');
        }

        if ($this->isMethod('PUT')) {
            $rules['lot_number'][] = Rule::unique('tenant.lots', 'lot_number')
                ->where('community_id', $this->community_id)
                ->whereNull('deleted_at')
                ->ignore($this->route('lot')->id);
        }

        return $rules;
    }

  
public function messages()
{
    $lots = request('lots', []);
    $messages = [];

    foreach ($lots as $index => $lot) {
        if (isset($lot['lot_number'])) {
            // Create a message only for this lot's unique rule
            $messages["lots.$index.lot_number.unique"] =
                "This lot {$lot['lot_number']} number already exists for the selected community.";
        }
    }

    return $messages;
}



    
}
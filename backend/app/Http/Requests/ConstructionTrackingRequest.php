<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ConstructionTrackingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            "lot_id" => ["required", Rule::exists("tenant.lots", "id")],
            "construction_status" => ["required", Rule::in(['planned', 'permitted', 'under_construction', 'completed'])],
            "permit_number" => ["nullable", "max:100"],
            "permit_issued_date" => ["nullable", "date"],
            "start_date" => ["nullable", "date"],
            "dig_date" => ["nullable", "date"],
            "footing_date" => ["nullable", "date"],
            "foundation_date" => ["nullable", "date"],
            "framing_date" => ["nullable", "date"],
            "roofing_date" => ["nullable", "date"],
            "four_way_date" => ["nullable", "date"],
            "city_final_date" => ["nullable", "date"],
            "finishing_date" => ["nullable", "date"],
            "estimated_completion_date" => ["nullable", "date"],
            "estimated_move_in_date" => ["nullable", "date"],
            "final_move_in_date" => ["nullable", "date"],
            "construction_completed_date" => ["nullable", "date"],
            "supervisor_id" => ["nullable", Rule::exists("tenant.users", "id")],
            "notes" => ["nullable", "string"],
        ];
    }
}
<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PreConstructionScheduleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            "lot_id" => ["required", "exists:tenant.lots,id"],
            "construction_meeting_scheduled" => ["nullable", "date"],
            "construction_meeting_held" => ["nullable", "date"],
            "redesign_start_date" => ["nullable", "date"],
            "redesign_finish_date" => ["nullable", "date"],
            "projected_packet_prep_date" => ["nullable", "date"],
            "packet_prep_completed_date" => ["nullable", "date"],
            "notes" => ["nullable", "string"],
        ];
    }
}
<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ConstructionTrackingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            "id" => $this->id,
            "lot_id" => $this->lot_id,
            "construction_status" => $this->construction_status,
            "permit_number" => $this->permit_number,
            "permit_issued_date" => $this->permit_issued_date,
            "start_date" => $this->start_date,
            "dig_date" => $this->dig_date,
            "footing_date" => $this->footing_date,
            "foundation_date" => $this->foundation_date,
            "framing_date" => $this->framing_date,
            "roofing_date" => $this->roofing_date,
            "four_way_date" => $this->four_way_date,
            "city_final_date" => $this->city_final_date,
            "finishing_date" => $this->finishing_date,
            "estimated_completion_date" => $this->estimated_completion_date,
            "estimated_move_in_date" => $this->estimated_move_in_date,
            "final_move_in_date" => $this->final_move_in_date,
            "construction_completed_date" => $this->construction_completed_date,
            "supervisor_id" => $this->supervisor_id,
            "notes" => $this->notes,
            
            "lot" => new LotResource($this->whenLoaded('lot')),
            "supervisor" => new EmployeeResource($this->whenLoaded('supervisor')),
        ];
    }
}
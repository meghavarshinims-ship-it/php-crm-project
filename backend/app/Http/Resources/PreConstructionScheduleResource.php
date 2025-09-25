<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PreConstructionScheduleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            "id" => $this->id,
            "lot_id" => $this->lot_id,
            "construction_meeting_scheduled" => $this->construction_meeting_scheduled,
            "construction_meeting_held" => $this->construction_meeting_held,
            "redesign_start_date" => $this->redesign_start_date,
            "redesign_finish_date" => $this->redesign_finish_date,
            "projected_packet_prep_date" => $this->projected_packet_prep_date,
            "packet_prep_completed_date" => $this->packet_prep_completed_date,
            "notes" => $this->notes,
            
            "lot" => new LotResource($this->whenLoaded('lot')),
        ];
    }
}
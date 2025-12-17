<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class LotResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
        
        return [
            "id" => $this->id,
            "lot_number" => $translate
                ? DynamicTranslator::auto_translate($this->lot_number, $lang)
                : $this->lot_number,
            "community_id" => $this->community_id,
            "home_design_id" => $this->home_design_id,
            "phase" => $this->phase,
            "lot_status_id" => $this->lot_status_id,
            "address" => $this->address,
            "lot_size" => $this->lot_size,
            "lot_size_acres" => $this->lot_size_acres,
            "lot_facing" => $this->lot_facing,
            "bedrooms" => $this->bedrooms,
            "bathrooms" => $this->bathrooms,
            "garage_capacity" => $this->garage_capacity,
            "home_design_story_id" => $this->home_design_story_id,
            "base_price" => $this->base_price,
            "lot_premium_price" => $this->lot_premium_price,
            "total_price" => $this->total_price,
            "reservation_fee" => $this->reservation_fee,
            "hoa_fees" => $this->hoa_fees,
            "buyer_id" => $this->buyer_id,
            "sales_agent_id" => $this->sales_agent_id,
            "contract_date" => $this->contract_date,
            "closing_date" => $this->closing_date,
            "is_qmi" => $this->is_qmi,
            "community" => new CommunityResource($this->whenLoaded('community')),
            "home_design" => new HomeDesignResource($this->whenLoaded('homeDesign')),
            "buyer" => new ContactResource($this->whenLoaded('buyer')),
            "sales_agent" => new EmployeeResource($this->whenLoaded('salesAgent')),
            "construction_tracking" => new ConstructionTrackingResource($this->whenLoaded('constructionTracking')),
            "pre_construction_schedule" => new PreConstructionScheduleResource($this->whenLoaded('preConstructionSchedule')),
            "lot_status" => new LotStatusResource($this->whenLoaded('lotStatus')),
            "lot_images" => $this->lot_images(),
            "visiting_hours" => $this->visiting_hours,
            "marketing_description" => $this->marketing_description,
            "virtual_tour_url" => $this->virtual_tour_url,
            "video_url" => $this->video_url,
            "is_model_home" => $this->is_model_home,
        ];
    }
}
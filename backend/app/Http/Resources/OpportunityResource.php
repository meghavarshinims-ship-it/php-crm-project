<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OpportunityResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            "id" => $this->id,
            "contact_name" => $this->contact_name,
            "email" => $this->email,
            "phone_no" => $this->phone_no,
            "opportunity_name" => $this->opportunity_name,
            "opportunity_stage_id" => $this->opportunity_stage_id,
            "opportunity_status_id" => $this->opportunity_status_id,
            "opportunity_value" => $this->opportunity_value,
            "owner_id" => $this->owner_id,
            "follower_id" => $this->follower_id,
            "business_name" => $this->business_name,
            "opportunity_source" => $this->opportunity_source,
            "order" => $this->order,
            "won_at" => $this->won_at,
            "lost_at" => $this->lost_at,
            "last_status_changed_at" => $this->last_status_changed_at,
            "last_stage_changed_at" => $this->last_stage_changed_at,
            "is_opportunity_converted" => $this->is_opportunity_converted,
            "date" => $this->date,
            "time" => $this->time,
            "meeting_location" => $this->meeting_location,
            "appointment_title" => $this->appointment_title,

            'tags' => TagResource::collection(
                $this->tags
            ),
            "opportunityStage" => new OpportunityStageResource(
                $this->opportunityStage
            ),
            "opportunityStatus" => new OpportunityStatusResource(
                $this->opportunityStatus
            ),
            "owner" => new EmployeeResource(
                $this->owner
            ),
            "employee" => new EmployeeResource(
                $this->employee
            ),
            "follower" => new EmployeeResource(
                $this->follower
            ),
        ];
    }
}

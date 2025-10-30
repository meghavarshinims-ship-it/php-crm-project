<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PiplineResource extends JsonResource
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
            "name" => $this->name,

            "stages" => OpportunityStageResource::collection(
                 $this->stages->sortBy('order')->values()
            ),
            'shares' => $this->whenLoaded('shares', function () {
                return $this->shares->map(function ($share) {
                    return [
                        'id'          => $share->id,
                        'user_id'     => $share->user_id,
                        'permission'  => $share->permission,
                        'record_status' => $share->record_status,
                    ];
                });
            })
        ];
    }
}

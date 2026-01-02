<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SavedRouteResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'route_date' => $this->route_date,
            'total_distance' => $this->total_distance,
            'estimated_time' => $this->estimated_time,
            'created_by' => $this->created_by,
            'version' => $this->version,
            'created_at' => $this->created_at,
            'stops' => SavedRouteStopResource::collection($this->whenLoaded('stops')),
            'creator' => new EmployeeResource($this->whenLoaded('creator')),
        ];
    }
}

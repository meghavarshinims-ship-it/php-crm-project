<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class SavedRouteResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
        
        if (!empty($request->all())) {
            return [
                'id' => $this->id,
                'name' => !empty($this->name) ? DynamicTranslator::auto_translate($this->name, $lang) : '',
                'route_date' => $this->route_date,
                'total_distance' => $this->total_distance,
                'estimated_time' => $this->estimated_time,
                'created_by' => $this->created_by,
                'version' => $this->version,
                'created_at' => $this->created_at,
                'stops' => SavedRouteStopResource::collection($this->whenLoaded('stops')),
                'creator' => new EmployeeResource($this->whenLoaded('creator')),
            ];
        } else {
            return [
                'id' => $this->id,
                'name' => !empty($this->name) ? DynamicTranslator::auto_translate($this->name, $lang) : '',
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
}
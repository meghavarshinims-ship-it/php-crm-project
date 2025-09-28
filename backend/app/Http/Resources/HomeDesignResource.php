<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class HomeDesignResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            "id" => $this->id,
            "name" => $this->name,
            "design_code" => $this->design_code,
            "product_type" => $this->product_type,
            "status_id" => $this->status_id,
            "square_footage" => $this->square_footage,
            "number_of_bedrooms" => $this->number_of_bedrooms,
            "number_of_bathrooms" => $this->number_of_bathrooms,
            "garage_capacity" => $this->garage_capacity,
            "home_design_story_id" => $this->home_design_story_id,
            "starting_price" => $this->starting_price,
            "end_price" => $this->end_price,
            "plan_description" => $this->plan_description,
            "virtual_walkthrough" => $this->virtual_walkthrough,
            "video_url" => $this->video_url,
            "brochure" => $this->getImage("brochure"),
            "status" => new HomeDesignStatusResource($this->whenLoaded('status')),
            "homeDesignStory" => new HomeDesignStoryResource($this->whenLoaded('homeDesignStory')),
            "communities" => $this->whenLoaded('communities', function () {
                return $this->communities->map(function ($community) {
                    return [
                        'id' => $community->id,
                        'name' => $community->name,
                        'marketing_name' => $community->marketing_name
                    ];
                });
            }),
            'floorplan_files' => $this->getMedia('home_design_files')
            ->filter(function ($media) {
                return isset($media->custom_properties['category']) && ($media->custom_properties['category'] == "floorplan");
            })
            ->map(function ($media) {
                return [
                    'id' => $media->id,
                    'url' => $media->getFullUrl(),
                    'name' => $media->name,
                    'custom_properties' => $media->custom_properties,
                ];
            })
            ->values(),
        ];
    }
}

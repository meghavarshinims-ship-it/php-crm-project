<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Models\Tenant\GalleryCategory;
use App\Helpers\DynamicTranslator;

class HomeDesignResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
        return [
            "id" => $this->id,
            "name" => $translate ? DynamicTranslator::auto_translate($this->name, $lang) : $this->name,
            "design_code" =>  $translate
                ? DynamicTranslator::auto_translate($this->design_code, $lang)
                : $this->design_code,
            "product_type" => $this->product_type,
            "status_id" => $this->status_id,
            "square_footage" => $this->square_footage,
            "number_of_bedrooms" => $this->number_of_bedrooms,
            "number_of_bathrooms" => $this->number_of_bathrooms,
            "no_of_exteriors" => $this->no_of_exteriors,
            "garage_capacity" => $this->garage_capacity,
            "home_design_story_id" => $this->home_design_story_id,
            "home_design_series_id" => $this->home_design_series_id,
            "starting_price" => $this->starting_price,
            "end_price" => $this->end_price,
            "plan_description" => $this->plan_description,
            "virtual_walkthrough" => $this->virtual_walkthrough,
            "video_url" => $this->video_url,
            "brochure" => $this->getImage("brochure"),
            "brochure_id" => $this->getMedia('brochure')->first()?->id,
            "status" => new HomeDesignStatusResource($this->whenLoaded('status')),
            "homeDesignStory" => new HomeDesignStoryResource($this->whenLoaded('homeDesignStory')),
            "homeDesignSeries" => new HomeDesignSeriesResource($this->whenLoaded('homeDesignSeries')),
            "communities" => $this->whenLoaded('communities', function () {
                return $this->communities->map(function ($community) {
                    return [
                        'id' => $community->id,
                        'name' => $community->name,
                        'marketing_name' => $community->marketing_name
                    ];
                });
            }),
            "files" => $this->whenLoaded('files', function () {
                return $this->files->map(function ($file) {
                    // Get category name using a simple query
                    $categoryId = $file->getCustomProperty('category');
                    $categoryName = GalleryCategory::where('id', $categoryId)->value('name');

                    return [
                        'id' => $file->id,
                        'title' => $file->getCustomProperty('title'),
                        'category' => $file->getCustomProperty('category'),
                        'category_name' => $categoryName,
                        'sort_order' => $file->getCustomProperty('sort_order'),
                        'is_online' => $file->getCustomProperty('is_online'),
                        'file_name' => $file->file_name,
                        'file_url' => $file->getUrl(),
                    ];
                })->sortBy('sort_order')->values();
            }),
        ];
    }
}

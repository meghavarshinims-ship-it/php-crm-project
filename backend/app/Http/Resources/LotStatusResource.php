<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class LotStatusResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
        return [
            "id" => $this->id,
            "name" => $translate
                ? DynamicTranslator::auto_translate($this->name, $lang)
                : $this->name,
            "slug" => $this->slug,
            "color" => $this->color,
            "sort_order" => $this->sort_order,
            "is_active" => $this->is_active,
            "description" => $this->description,
            "created_at" => $this->created_at,
            "updated_at" => $this->updated_at,
            
            // Include counts for admin purposes
            "lots_count" => $this->whenLoaded('lots', function () {
                return $this->lots->count();
            }),
        ];
    }
}
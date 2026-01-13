<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;
class CountryResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        $translate = $lang == 'en' ? false : $request->get('translation', false);
        
        return [
            "id" => $this->id,
            "name" => $translate ? DynamicTranslator::auto_translate($this->name, $lang) : $this->name,
            // "iso_code" => $this->iso_code,
            // "is_region_support" => $this->is_region_support
        ];
    }
}

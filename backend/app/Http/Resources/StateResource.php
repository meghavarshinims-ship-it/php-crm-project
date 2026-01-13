<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class StateResource extends JsonResource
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
        return [
            "id" => $this->id,
            // "country_id" => $this->country_id,
            "name" => $translate ? DynamicTranslator::auto_translate($this->name, $lang) : $this->name,
            // "iso_code" => $this->iso_code,
        ];
    }
}

<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class OpportunityStageResource extends JsonResource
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
            "name" =>  $translate ? DynamicTranslator::auto_translate($this->name, $lang) : $this->name,
            "order" => $this->order,
            "value" => $this->opportunities_sum_opportunity_value ?? 0,
            "opportunities_count" => $this->opportunities_count ?? 0,
            'pipeline_name'   => $this->pipline_id,
            'pipeline_name' => $this->whenLoaded(
                'pipline',
                fn () => $this->pipline?->name
            ),
            // "is_contact_stage" => $this->is_contact_stage,
        ];
    }
}

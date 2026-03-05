<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class PiplineResource extends JsonResource
{
    protected $view;

    public function __construct($resource, $view = '')
    {
        parent::__construct($resource);
        $this->view = $view;
    }

    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
        $view = $this->view ?: $request->get('view');

        if ($view == 'list') {
            // List view with translation
            return [
                "id" => $this->id,
                "name" => DynamicTranslator::auto_translate($this->name, $lang),

                // Simple stages array for list view
                "stages_count" => $this->stages_count ?? $this->stages->count() ?? 0,
                "opportunities_count" => $this->opportunities_count
                    ?? ($this->relationLoaded('opportunities') ? $this->opportunities->count() : 0),

                // Translated stage names if needed
                "stage_names" => $this->stages->sortBy('order')->map(function ($stage) use ($lang) {
                    return DynamicTranslator::auto_translate($stage->name, $lang);
                })->values()->toArray(),

                'shares' => $this->whenLoaded('shares', function () {
                    return $this->shares->map(function ($share) {
                        return [
                            'id'          => $share->id,
                            'user_id'     => $share->user_id,
                            'permission'  => $share->permission,
                            'record_status' => $share->record_status,
                        ];
                    });
                }),
                "agent" => $this->relationLoaded('agent') ? $this->agent : null,
            ];
        } elseif ($view == 'dropdown') {
            return [
                "id" => $this->id,
                "name" => DynamicTranslator::auto_translate($this->name, $lang),
            ];
        } elseif ($view == 'dropdownstage') {
            return [
                "id" => $this->id,
                "name" => DynamicTranslator::auto_translate($this->name, $lang),
                "stages" => $this->relationLoaded('stages') ? $this->stages->sortBy('order')->map(function ($stage) use ($lang) {
                    return [
                        'id' => $stage->id,
                        'name' => DynamicTranslator::auto_translate($stage->name, $lang)
                    ];
                })->values() : [],
            ];
        } else {
            // Detailed view with translation
            return [
                "id" => $this->id,
                "name" => DynamicTranslator::auto_translate($this->name, $lang),

                "stages_count" => $this->stages_count ?? $this->stages->count() ?? 0,
                "opportunities_count" => $this->opportunities_count
                    ?? ($this->relationLoaded('opportunities') ? $this->opportunities->count() : 0),
                "stages" => $this->relationLoaded('stages')
                    ? OpportunityStageResource::collection($this->stages->sortBy('order')->values())
                    : [],


                'shares' => $this->whenLoaded('shares', function () {
                    return $this->shares->map(function ($share) {
                        return [
                            'id'          => $share->id,
                            'user_id'     => $share->user_id,
                            'permission'  => $share->permission,
                            'record_status' => $share->record_status,
                        ];
                    });
                }),

                // Additional translated fields if they exist on your model
                "description" => $this->description ? DynamicTranslator::auto_translate($this->description, $lang) : null,
                "created_by_name" => $this->relationLoaded('createdBy') && $this->createdBy
                    ? trim(
                        DynamicTranslator::auto_translate($this->createdBy->first_name, $lang) . ' ' .
                            ($this->createdBy->last_name ? DynamicTranslator::auto_translate($this->createdBy->last_name, $lang) : '')
                    )
                    : null,
                "created_at" => $this->created_at,
                "updated_at" => $this->updated_at,
                "agent" => $this->relationLoaded('agent') ? $this->agent : null,
                "formatted_created_at" => $this->created_at ? $this->created_at : null,
                "formatted_updated_at" => $this->updated_at ? $this->updated_at : null,
            ];
        }
    }
}

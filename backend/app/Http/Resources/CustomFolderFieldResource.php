<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class CustomFolderFieldResource extends JsonResource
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

        $fields = $this->fields;
        if (is_array($fields)) {
            if (isset($fields['label'])) {
                $fields['label'] = DynamicTranslator::auto_translate($fields['label'], $lang);
            }
            if (isset($fields['placeholder'])) {
                $fields['placeholder'] = DynamicTranslator::auto_translate($fields['placeholder'], $lang);
            }
            if (isset($fields['options']) && is_array($fields['options'])) {
                foreach ($fields['options'] as $key => $option) {
                    if (is_string($option)) {
                        $fields['options'][$key] = DynamicTranslator::auto_translate($option, $lang);
                    }
                }
            }
        }

        return [
            'id' => $this->id,
            'key' => $this->key,
            'label' => DynamicTranslator::auto_translate($this->label, $lang),
            'fields' => $fields,
            'sort_order' => $this->sort_order,
            'deletable' => $this->deletable,
            'custom_folder_id' => $this->custom_folder_id,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'custom_folder' => new CustomFolderResource($this->whenLoaded('customFolder')),
        ];
    }
}

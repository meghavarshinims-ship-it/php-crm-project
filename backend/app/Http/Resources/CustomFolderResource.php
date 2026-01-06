<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class CustomFolderResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        $fields = $this->fields;

        if (is_array($fields)) {
            if (isset($fields['label'])) {
                $fields['label'] = DynamicTranslator::auto_translate($fields['label'], $lang);
            }
            if (isset($fields['placeholder'])) {
                $fields['placeholder'] = DynamicTranslator::auto_translate($fields['placeholder'], $lang);
            }
            if (isset($fields['labels']) && is_array($fields['labels'])) {
                foreach ($fields['labels'] as $key => $value) {
                    if (is_string($value)) {
                        $fields['labels'][$key] = DynamicTranslator::auto_translate($value, $lang);
                    }
                }
            }
        }

        return [
            'id' => $this->id,
            'key' => $this->key,
            'deletable' => $this->deletable,
            'type' => DynamicTranslator::auto_translate($this->type->value ?? $this->type, $lang),
            'fields' => $fields,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'deleted_at' => $this->when($this->deleted_at, $this->deleted_at),
            'custom_folder_fields_count' => $this->whenCounted('customFolderFields'),
            'custom_folder_fields' => CustomFolderFieldResource::collection($this->whenLoaded('customFolderFields')),
        ];
    }
}

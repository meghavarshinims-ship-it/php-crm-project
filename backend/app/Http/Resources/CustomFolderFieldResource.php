<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomFolderFieldResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'key' => $this->key,
            'label' => $this->label,
            'fields' => $this->fields,
            'sort_order' => $this->sort_order,
            'deletable' => $this->deletable,
            'custom_folder_id' => $this->custom_folder_id,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'custom_folder' => new CustomFolderResource($this->whenLoaded('customFolder')),
        ];
    }
}

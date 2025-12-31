<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomFolderResource extends JsonResource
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
            'deletable' => $this->deletable,
            'type' => $this->type,
            'fields' => $this->fields,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'deleted_at' => $this->when($this->deleted_at, $this->deleted_at),
            'custom_folder_fields_count' => $this->whenCounted('customFolderFields'),
            'custom_folder_fields' => CustomFolderFieldResource::collection($this->whenLoaded('customFolderFields')),
        ];
    }
}

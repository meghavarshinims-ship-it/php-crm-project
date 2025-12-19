<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class FilesResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
        
        $data = [
            'id' => $this->id ?? $this['id'] ?? null,
            'name' => $this->name ?? $this['name'] ?? null,
            'type' => $this->type ?? $this['type'] ?? null,
            'size' => $this->size ?? $this['size'] ?? null,
            'mimeType' => $this->mimeType ?? $this['mimeType'] ?? null,
            'webViewLink' => $this->webViewLink ?? $this['webViewLink'] ?? null,
            'webContentLink' => $this->webContentLink ?? $this['webContentLink'] ?? null,
            'createdTime' => $this->createdTime ?? $this['createdTime'] ?? null,
            'modifiedTime' => $this->modifiedTime ?? $this['modifiedTime'] ?? null,
        ];
        
        // Apply translation if enabled
        if ($translate) {
            $data['name_display'] = isset($data['name']) ? DynamicTranslator::auto_translate($data['name'], $lang) : null;
            $data['type_display'] = isset($data['type']) ? DynamicTranslator::auto_translate($data['type'], $lang) : null;
            $data['mimeType_display'] = isset($data['mimeType']) ? DynamicTranslator::auto_translate($data['mimeType'], $lang) : null;
        }
        
        return $data;
    }
}
<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class LeadSourceResource extends JsonResource
{
    public function toArray($request): array
    {
        $lang       = $request->get('lang', 'en');
        $translate  = filter_var($request->get('translation', false), FILTER_VALIDATE_BOOLEAN);
        $type       = $request->get('type'); // dropdown / full

        $data = [
            'id'   => $this->id,
            'name' => $translate
                ? DynamicTranslator::auto_translate($this->name, $lang)
                : $this->name,
        ];

        // Add extra fields only if NOT dropdown
        if ($type !== 'dropdown') {
            $data += [
                'description' => $this->description,
                'status'      => $this->status,
                'created_at'  => $this->created_at,
                'updated_at'  => $this->updated_at,
            ];
        }

        return $data;
    }
}

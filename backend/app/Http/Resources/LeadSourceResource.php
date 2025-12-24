<?php
namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class LeadSourceResource extends JsonResource
{
    public function toArray($request): array
    {
        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
        return [
            'id'          => $this->id,
            'name'        => $translate ? DynamicTranslator::auto_translate($this->name, $lang) : $this->name,
            'description' => $this->description,
            'status'      => $this->status,
            'created_at'  => $this->created_at,
            'updated_at'  => $this->updated_at,
        ];
    }
}

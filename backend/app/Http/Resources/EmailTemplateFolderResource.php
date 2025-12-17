<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class EmailTemplateFolderResource extends JsonResource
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
            "name" => $translate ? DynamicTranslator::auto_translate($this->name, $lang) : $this->name,
            "updated_at" => refactorDateTimezone($this->updated_at, "m/d/Y"),
            "updated_by" => new EmployeeResource(
                $this->createdBy
            ),
        ];
    }
}

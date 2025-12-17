<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;
class DashboardAuditResource extends JsonResource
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
            "model" => class_basename($this->auditable_type),
            "title" => $translate ? DynamicTranslator::auto_translate(getDashboardAuditTitle($this), $lang) : DynamicTranslator::auto_translate(getDashboardAuditTitle($this), $lang),
            "date_time" => $this->created_at 
                ? refactorDateTimezone($this->created_at, 'M d, Y') 
                : null,
            "time" => $this->created_at 
            ? refactorDateTimezone($this->created_at, 'g:i A') // 12-hour format with AM/PM
            : null
        ];
    }
}

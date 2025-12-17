<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;
class AuditResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        //format('M j, Y g:i a')
        $lang = $request->get('lang', 'en');

        $translate = $request->get('translation', false);
        return [
            "id" => $this->id,
            // "title" => getAuditTitle($this),
            "title" => $translate ? DynamicTranslator::auto_translate(getAuditTitle($this), $lang) : DynamicTranslator::auto_translate(getDashboardAuditTitle($this, true), $lang),
            "by" => DynamicTranslator::auto_translate(optional($this->user)->first_name ?? 'System', $lang),
            // "date_time" => $this->created_at->format('M j, Y'),
            "date_time" => $this->created_at
                ? refactorDateTimezone($this->created_at, 'M j, Y') 
                : null,
            // "time" => $this->created_at
            //             ? $this->created_at->format('g:i A') // e.g. 6:30 PM
            //             : null,
            "time" => $this->created_at
                ? refactorDateTimezone($this->created_at, 'g:i A') 
                : null,
        ];
    }
}

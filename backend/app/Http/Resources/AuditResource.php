<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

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
        return [
            "id" => $this->id,
            // "title" => getAuditTitle($this),
            "title" => getDashboardAuditTitle($this, true),
            "by" => optional($this->user)->first_name ?? 'System',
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

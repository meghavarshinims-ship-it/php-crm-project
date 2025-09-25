<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DashboardAuditResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            "id" => $this->id,
            "model" => class_basename($this->auditable_type),
            "title" => getDashboardAuditTitle($this),
            "module" => $this->calss_base_name,
            "by" => optional($this->user)->first_name ?? 'System',
            "date_time" => $this->created_at->format('M j, Y')
        ];
    }
}

<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EmailTemplateFolderResource extends JsonResource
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
            "name" => $this->name,
            "updated_at" => refactorDateTimezone($this->updated_at, "m/d/Y"),
            "updated_by" => new EmployeeResource(
                $this->createdBy
            ),
        ];
    }
}

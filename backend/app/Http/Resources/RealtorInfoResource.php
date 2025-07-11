<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RealtorInfoResource extends JsonResource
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
            "realtor_id" => $this->realtor_id,
            "contact_id" => $this->contact_id,
            "is_preferred_realtor" => $this->is_preferred_realtor,
            "first_name" => $this->first_name,
            "last_name" => $this->last_name,
            "phone_no" => $this->phone_no,
            "email" => $this->email,
            "brokerage" => $this->brokerage,
            "comment" => $this->comment,
            "realtor" => new RealtorResource(
                $this->realtor
            ),
        ];
    }
}

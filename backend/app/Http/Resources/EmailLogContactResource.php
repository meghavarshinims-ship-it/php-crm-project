<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EmailLogContactResource extends JsonResource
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
            "first_name" => $this->first_name,
            "last_name" => $this->last_name ?? '',
            "gender" => $this->gender,
            "nick_name" => $this->nick_name,
            "email" => $this->email,
            "phone_no" => $this->phone_no,
            "home_phone_no" => $this->home_phone_no,
            "profile" => $this->profile,
        ];
    }
}

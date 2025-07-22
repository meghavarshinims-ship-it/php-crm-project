<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EmployeeResource extends JsonResource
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
            "username" => $this->username,
            "first_name" => $this->first_name,
            "last_name" => $this->last_name,
            "work_email" => $this->work_email,
            "personal_email" => $this->personal_email,
            "mobile_no" => $this->mobile_no,
            "work_phone_no" => $this->work_phone_no,
            "country_id" => $this->country_id,
            "state_id" => $this->state_id,
            "city_id" => $this->city_id,
            "address" => $this->address,
            "employee_id" => $this->employee_id,
            "profile_picture" => $this->profile_picture,
            "date_of_birth" => $this->date_of_birth,
            "job_title" => $this->job_title,
            "role_id" => $this->role_id,
            "permissions" => $this->permissions,
            "salary_type" => $this->salary_type,
            "current_pay" => $this->current_pay,
            "salary_effective_date" => $this->salary_effective_date,
            "emergency_first_name" => $this->emergency_first_name,
            "emergency_last_name" => $this->emergency_last_name,
            "emergency_relationship" => $this->emergency_relationship,
            "emergency_email" => $this->emergency_email,
            "emergency_mobile_no" => $this->emergency_mobile_no,
            "is_active" => $this->is_active,
        ];
    }
}

<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class ResellerResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        
        // Handle both arrays and objects
        $id = is_array($this->resource) ? ($this['id'] ?? null) : $this->id;
        $name = is_array($this->resource) ? ($this['name'] ?? '') : $this->name;
        $email = is_array($this->resource) ? ($this['email'] ?? '') : $this->email;
        $phone = is_array($this->resource) ? ($this['phone_number'] ?? '') : $this->phone;
        $contactPerson = is_array($this->resource) ? ($this['contact_person'] ?? '') : $this->contact_person;
        $logo = is_array($this->resource) ? ($this['reseller_logo'] ?? '') : $this->logo;
        $companiesCount = is_array($this->resource) ? ($this['no_of_companies'] ?? 0) : $this->companies_count;
        
        return [
            "id" => $id,
            "name" => $name ? DynamicTranslator::auto_translate($name, $lang) : '',
            "email" => $email,
            "phone" => $phone,
            "phone_number" => $phone, // Keep both for compatibility
            "contact_person" => $contactPerson ? DynamicTranslator::auto_translate($contactPerson, $lang) : '',
            "reseller_logo" => $logo,
            "no_of_companies" => $companiesCount,
            "employee_id" => is_array($this->resource) ? ($this['employee_id'] ?? null) : $this->employee_id,
            "created_at" => is_array($this->resource) ? ($this['created_at'] ?? null) : $this->created_at,
        ];
    }
}
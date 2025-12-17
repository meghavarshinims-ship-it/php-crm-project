<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator; // Add this import

class EmailLogContactResource extends JsonResource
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
            "first_name" => $translate && $this->first_name 
                ? DynamicTranslator::auto_translate($this->first_name, $lang) 
                : $this->first_name,
            "last_name" => $translate && $this->last_name 
                ? DynamicTranslator::auto_translate($this->last_name, $lang) 
                : ($this->last_name ?? ''),
            "gender" => $translate && $this->gender 
                ? DynamicTranslator::auto_translate($this->gender, $lang) 
                : $this->gender,
            "nick_name" => $translate && $this->nick_name 
                ? DynamicTranslator::auto_translate($this->nick_name, $lang) 
                : $this->nick_name,
            "email" => $this->email,
            "phone_no" => $this->phone_no,
            "home_phone_no" => $this->home_phone_no,
            "profile" => $this->profile,
            
            // Add display fields for translated versions
            "first_name_display" => $translate && $this->first_name 
                ? DynamicTranslator::auto_translate($this->first_name, $lang) 
                : $this->first_name,
            "last_name_display" => $translate && $this->last_name 
                ? DynamicTranslator::auto_translate($this->last_name, $lang) 
                : ($this->last_name ?? ''),
            "full_name" => $translate 
                ? ($this->first_name ? DynamicTranslator::auto_translate($this->first_name, $lang) : '') . 
                  ($this->last_name ? ' ' . DynamicTranslator::auto_translate($this->last_name, $lang) : '')
                : trim(($this->first_name ?? '') . ' ' . ($this->last_name ?? '')),
        ];
    }
}
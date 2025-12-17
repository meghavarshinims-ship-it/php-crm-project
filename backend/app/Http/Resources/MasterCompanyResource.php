<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class MasterCompanyResource extends JsonResource
{
    protected $lang;
    
    public function __construct($resource, $lang = 'en')
    {
        parent::__construct($resource);
        $this->lang = $lang;
    }
    
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', $this->lang);
        
        return [
            "id" => $this->id,
            "name" => $this->name ? DynamicTranslator::auto_translate($this->name, $lang) : '',
            "slug" => $this->slug,
            "identifier" => $this->identifier,
            "database_name" => $this->database_name,
            "email" => $this->email,
            "phone" => $this->phone,
            "address" => $this->address ? DynamicTranslator::auto_translate($this->address, $lang) : '',
            "status" => $this->status ? DynamicTranslator::auto_translate($this->status, $lang) : '',
            "settings" => $this->settings,
        ];
    }
}
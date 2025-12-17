<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class ContactConversionReportResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        
        return [
            "Contact_Name" => $this->Contact_Name ? DynamicTranslator::auto_translate($this->Contact_Name, $lang) : 'Unknown',
            "Source" => $this->Source ? DynamicTranslator::auto_translate($this->Source, $lang) : 'Unknown',
            "Contact_Date" => $this->Contact_Date,
            "Opportunities" => (int) $this->Opportunities,
            "Total_Value" => $this->Total_Value,
            "Conversion_Status" => $this->Conversion_Status,
            
            // Raw values for sorting if needed
            "Opportunities_Raw" => (int) $this->Opportunities,
            "Total_Value_Raw" => (float) str_replace(['$', ','], '', $this->Total_Value),
        ];
    }
}
<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class ContactsOpportunitiesReportResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        // dd([DynamicTranslator::auto_translate($this->Source, $lang),$this->Source]);
        // Keep the original field names to maintain compatibility
        return [
            "Source" => $this->Source ? DynamicTranslator::auto_translate($this->Source, $lang) : 'Unknown',
            "Total_Leads" => (int) $this->Total_Leads,
            "Opportunities" => (int) $this->Opportunities,
            "Deals_Won" => (int) $this->Deals_Won,
            "Conversion_Rate" => $this->Conversion_Rate,
            "Revenue" => $this->Revenue,
        ];
    }
}
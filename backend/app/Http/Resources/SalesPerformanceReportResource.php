<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class SalesPerformanceReportResource extends JsonResource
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
            'Salesperson' => $this['Salesperson'] ? DynamicTranslator::auto_translate($this['Salesperson'], $lang) : 'Unknown',
            'Total_Opportunities' => (int) $this['Total_Opportunities'],
            'Deals_Won' => (int) $this['Deals_Won'],
            'Total_Value' => $this['Total_Value'],
            'Average_Deal_Size' => $this['Average_Deal_Size'],
            'Win_Rate' => $this['Win_Rate'],
            
            // Raw numeric values for sorting
            'Total_Opportunities_Raw' => (int) $this['Total_Opportunities'],
            'Deals_Won_Raw' => (int) $this['Deals_Won'],
            'Total_Value_Raw' => (float) str_replace(['$', ' ', ','], '', $this['Total_Value']),
            'Average_Deal_Size_Raw' => (float) $this['Average_Deal_Size'],
            'Win_Rate_Raw' => (float) str_replace(['%', ' '], '', $this['Win_Rate']),
        ];
    }
}
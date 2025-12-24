<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class BillingResource extends JsonResource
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
            'id' => $this->id,
            'company_id' => $this->company_id,
            'billing_frequency' => $this->billing_frequency ? DynamicTranslator::auto_translate($this->billing_frequency, $lang) : '',
            'billing_type' => $this->billing_type ? DynamicTranslator::auto_translate($this->billing_type, $lang) : '',
            'cost' => $this->cost,
            'billing_month' => $this->billing_month,
            'billing_date' => $this->formatted_billing_date ?? $this->billing_date,
            'billing_due_days' => $this->billing_due_days,
            'tax_percentage' => $this->tax_percentage,
            'invoice_notes' => $this->invoice_notes ? DynamicTranslator::auto_translate($this->invoice_notes, $lang) : '',
            'created_at' => $this->created_at ? $this->created_at->format('m/d/Y') : null,
            'updated_at' => $this->updated_at ? $this->updated_at->format('m/d/Y') : null,
            'company_name' => $this->company->name ? DynamicTranslator::auto_translate($this->company->name, $lang) : 'N/A',
            'total' => $this->total,
            'stop_generating_invoice' => $this->stop_generating_invoice,
            
            // Add additional fields for compatibility
            'company_email' => $this->company->email ?? '',
            'formatted_billing_date' => $this->formatted_billing_date ?? null,
            'formatted_cost' => $this->formatted_cost ?? '$0.00',
            
            // Translated display fields
            'billing_frequency_display' => $this->billing_frequency ? DynamicTranslator::auto_translate($this->billing_frequency, $lang) : '',
            'billing_type_display' => $this->billing_type ? DynamicTranslator::auto_translate($this->billing_type, $lang) : '',
        ];
    }
}
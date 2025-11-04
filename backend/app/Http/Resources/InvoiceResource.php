<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InvoiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'company_id' => $this->company_id,
            'total_amount' => (string) $this->total_amount,
            'paid_amount' => (string) $this->paid_amount,
            'created_date' => $this->created_date?->toISOString(),
            'due_days' => $this->due_days,
            'due_date' => $this->due_date?->toISOString(),
            'email_sent_at' => $this->email_sent_at?->toISOString(),
            'status' => $this->status,
            'payment_method' => $this->payment_method,
            'payment_date' => $this->payment_date?->toISOString(),
            'tax_percentage' => (string) $this->tax_percentage,
            'billing_frequency' => $this->billing_frequency,
            'billing_type' => $this->billing_type,
            'fixed_price' => (string) $this->fixed_price,
            'price_per_employee' => (string) $this->price_per_employee,
            'number_of_employees' => $this->number_of_employees,
            'invoice_notes' => $this->invoice_notes,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}

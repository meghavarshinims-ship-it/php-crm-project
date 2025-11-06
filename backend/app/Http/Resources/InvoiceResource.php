<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Carbon\Carbon;

class InvoiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {

        $baseAmount = (float) $this->total_amount;
        $taxPercent = (float) $this->tax_percentage;

        $taxAmount = ($baseAmount * $taxPercent) / 100;
        $grandTotal = $baseAmount + $taxAmount;

        $paidAmount = (float) $this->paid_amount;

        $dueDate = $this->due_date ? Carbon::parse($this->due_date) : null;
        $today = Carbon::today();

        $baseStatus = $this->status;
        $protectedStatuses = ['failed', 'cancelled', 'processing'];

        if ($paidAmount >= $grandTotal && $grandTotal > 0) {
            $computedStatus = 'paid';
        }
        elseif (in_array($baseStatus, $protectedStatuses)) {
            $computedStatus = $baseStatus;
        }
        elseif ($paidAmount > 0 && $paidAmount < $grandTotal) {
    
            if ($dueDate && $dueDate->gt($today)) {
                $computedStatus = 'overdue';
            } else {
                $computedStatus = 'partially_paid';
            }
        }
        elseif ($dueDate && $dueDate->gt($today)) {
            $computedStatus = 'overdue';
        }
        else {
            $computedStatus = 'unpaid';
        }

        return [
            'id' => $this->id,
            'company_id' => $this->company_id,

            'company_name' => $this->company?->name,
            'total_amount' => (string) $grandTotal,
            'paid_amount' => (string) $this->paid_amount,
            'created_date' => $this->created_date?->toISOString(),
            'due_days' => $this->due_days,
            'due_date' => $this->due_date?->toISOString(),
            'email_sent_at' => $this->email_sent_at?->toISOString(),
            'status' =>$computedStatus,
            'payment_method' => $this->payment_method,
            'payment_date' => $this->payment_date
                            ? $this->payment_date->format('m/d/Y')
                            : '-',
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

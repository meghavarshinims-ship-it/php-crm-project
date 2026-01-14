<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Carbon\Carbon;
use App\Helpers\DynamicTranslator;

class InvoiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
         $view = $request->get('view', 'detail');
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
            if ($dueDate && $today->gt($dueDate)) {
                $computedStatus = 'overdue';
            } else {
                $computedStatus = 'partially_paid';
            }
        }
        elseif ($dueDate && $today->gt($dueDate)) {
            $computedStatus = 'overdue';
        }
        else {
            $computedStatus = 'unpaid';
        }

        // Apply translation only if translation flag is true
        $statusTranslation = $translate ? DynamicTranslator::auto_translate($computedStatus, $lang) : $computedStatus;
        $billingFrequencyTranslation = $translate && $this->billing_frequency ? DynamicTranslator::auto_translate($this->billing_frequency, $lang) : $this->billing_frequency;
        $billingTypeTranslation = $translate && $this->billing_type ? DynamicTranslator::auto_translate($this->billing_type, $lang) : $this->billing_type;
        $paymentMethodTranslation = $translate && $this->payment_method ? DynamicTranslator::auto_translate($this->payment_method, $lang) : $this->payment_method;
        $companyNameTranslation = $translate && $this->company?->name ? DynamicTranslator::auto_translate($this->company->name, $lang) : $this->company?->name;
        $invoiceNotesTranslation = $translate && $this->invoice_notes ? DynamicTranslator::auto_translate($this->invoice_notes, $lang) : $this->invoice_notes;
        if($view=='invoicelist'){
        return [
            'id' => $this->id,
            // 'company_id' => $this->company_id,
            'company_name' => $companyNameTranslation,
            'total_amount' => (string) $grandTotal,
            'paid_amount' => (string) $this->paid_amount,
            'created_date' => $this->created_date?->toISOString(),
            'due_days' => $this->due_days,
            'due_date' => $this->due_date?->toISOString(),
            // 'email_sent_at' => $this->email_sent_at?->toISOString(),
            'status' => $computedStatus,
            // 'status_display' => $statusTranslation,
            // 'payment_method' => $this->payment_method,
            // 'payment_method_display' => $paymentMethodTranslation,
            'payment_date' => $this->payment_date
                            ? $this->payment_date->format('m/d/Y')
                            : '-',
            'tax_percentage' => (string) $this->tax_percentage,
            'billing_frequency' => $this->$billingFrequencyTranslation,
            'billing_frequency_display' => $billingFrequencyTranslation,
            // 'billing_type' => $this->billing_type,
            // 'billing_type_display' => $billingTypeTranslation,
            // 'fixed_price' => (string) $this->fixed_price,
            // 'price_per_employee' => (string) $this->price_per_employee,
            // 'number_of_employees' => $this->number_of_employees,
            // 'invoice_notes' => $this->invoice_notes,
            // 'invoice_notes_display' => $invoiceNotesTranslation,
            // 'created_at' => $this->created_at?->toISOString(),
            // 'updated_at' => $this->updated_at?->toISOString(),
            
            // Add formatted amounts for display
            'formatted_total_amount' => '$' . number_format($grandTotal, 2),
            'formatted_paid_amount' => '$' . number_format($this->paid_amount, 2),
        ];
                    
        }
        return [
            'id' => $this->id,
                    'company_id' => $this->company_id,
                    'company_name' => $companyNameTranslation,
                    'total_amount' => (string) $grandTotal,
                    'paid_amount' => (string) $this->paid_amount,
                    'created_date' => $this->created_date?->toISOString(),
                    'due_days' => $this->due_days,
                    'due_date' => $this->due_date?->toISOString(),
                    'email_sent_at' => $this->email_sent_at?->toISOString(),
                    'status' => $computedStatus,
                    'status_display' => $statusTranslation,
                    'payment_method' => $this->payment_method,
                    'payment_method_display' => $paymentMethodTranslation,
                    'payment_date' => $this->payment_date
                                    ? $this->payment_date->format('m/d/Y')
                                    : '-',
                    'tax_percentage' => (string) $this->tax_percentage,
                    'billing_frequency' => $this->$billingFrequencyTranslation,
                    'billing_frequency_display' => $billingFrequencyTranslation,
                    'billing_type' => $this->billing_type,
                    'billing_type_display' => $billingTypeTranslation,
                    'fixed_price' => (string) $this->fixed_price,
                    'price_per_employee' => (string) $this->price_per_employee,
                    'number_of_employees' => $this->number_of_employees,
                    'invoice_notes' => $this->invoice_notes,
                    'invoice_notes_display' => $invoiceNotesTranslation,
                    'created_at' => $this->created_at?->toISOString(),
                    'updated_at' => $this->updated_at?->toISOString(),
                    
                    // Add formatted amounts for display
                    'formatted_total_amount' => '$' . number_format($grandTotal, 2),
                    'formatted_paid_amount' => '$' . number_format($this->paid_amount, 2),
                ];
    }
}
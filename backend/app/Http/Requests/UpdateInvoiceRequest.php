<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateInvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'company_id' => ['sometimes','integer','exists:companies,id'],
            'total_amount' => ['sometimes','numeric','min:0'],
            'paid_amount' => ['sometimes','numeric','min:0'],
            'created_date' => ['sometimes','date'],
            'due_days' => ['sometimes','integer','min:0'],
            'due_date' => ['sometimes','date'],
            'email_sent_at' => ['sometimes','date'],
            'status' => ['sometimes','string','max:16'],
            'payment_method' => ['sometimes','string','max:16'],
            'payment_date' => ['sometimes','date'],
            'tax_percentage' => ['sometimes','numeric','min:0'],
            'billing_frequency' => ['sometimes','string','max:20'],
            'billing_type' => ['sometimes','string','max:20'],
            'fixed_price' => ['sometimes','numeric','min:0'],
            'price_per_employee' => ['sometimes','numeric','min:0'],
            'number_of_employees' => ['sometimes','integer','min:0'],
            'invoice_notes' => ['sometimes','string'],
        ];
    }
}

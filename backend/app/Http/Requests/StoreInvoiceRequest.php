<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreInvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // replace with auth/permission checks if needed
    }

    public function rules(): array
    {
        return [
            'company_id' => ['required','integer','exists:companies,id'],
            'total_amount' => ['required','numeric','min:0'],
            'paid_amount' => ['nullable','numeric','min:0'],
            'created_date' => ['nullable','date'],
            'due_days' => ['nullable','integer','min:0'],
            'due_date' => ['nullable','date'],
            'email_sent_at' => ['nullable','date'],
            'status' => ['nullable','string','max:16'],
            'payment_method' => ['nullable','string','max:16'],
            'payment_date' => ['nullable','date'],
            'tax_percentage' => ['nullable','numeric','min:0'],
            'billing_frequency' => ['nullable','string','max:20'],
            'billing_type' => ['nullable','string','max:20'],
            'fixed_price' => ['nullable','numeric','min:0'],
            'price_per_employee' => ['nullable','numeric','min:0'],
            'number_of_employees' => ['nullable','integer','min:0'],
            'invoice_notes' => ['nullable','string'],
        ];
    }
}

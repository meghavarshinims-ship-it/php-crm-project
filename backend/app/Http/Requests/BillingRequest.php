<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BillingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Allow all authenticated users, adjust as needed
    }

    public function rules(): array
    {
        $billingId = $this->route('id') ?? null;

        return [
            'company_type' => 'required|string|max:255',
            'company' => 'required|string|max:255',
            'billing_frequency' => 'required|string|in:Daily,Weekly,Monthly,Quarterly,Yearly', // adjust your allowed frequencies
            'billing_type' => 'required|string|max:255',
            'billing_type_cost' => 'required|numeric|min:0',
            'billing_generation_date' => 'required|date',
            'payment_due_days' => 'required|integer|min:0',
            'tax_percentage' => 'required|numeric|min:0|max:100',
            'total_amount' => 'required|numeric|min:0',
            'invoice_notes' => 'nullable|string|max:2000',
        ];
    }

    public function messages(): array
    {
        return [
            'company_type.required' => 'Company type is required',
            'company.required' => 'Company is required',
            'billing_frequency.required' => 'Billing frequency is required',
            'billing_type.required' => 'Billing type is required',
            'billing_type_cost.required' => 'Billing cost is required',
            'billing_generation_date.required' => 'Billing generation date is required',
            'payment_due_days.required' => 'Payment due days are required',
            'tax_percentage.required' => 'Tax percentage is required',
            'total_amount.required' => 'Total amount is required',
        ];
    }
}

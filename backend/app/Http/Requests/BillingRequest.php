<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BillingRequest extends FormRequest
{
    public function authorize()
    {
        return true;
    }

    public function rules()
    {
        $id = $this->route('id');

        return [
            'company' => 'required|string|max:255', // Add company field
            'billing_frequency' => 'required|string|in:monthly,quarterly,yearly',
            'billing_type' => 'required|string|in:flat,employee',
            'cost' => 'required|numeric|min:0',
            'billing_month' => 'required_unless:billing_frequency,monthly|integer|between:0,12',
            'billing_date' => 'required|integer|between:1,28',
            'billing_due_days' => 'required|integer|min:0',
            'tax_percentage' => 'nullable|numeric|min:0|max:100',
            'invoice_notes' => 'nullable|string|max:500',
        ];
    }

    public function messages()
    {
        return [
            'company.required' => 'Company name is required.',
            'billing_frequency.in' => 'Billing frequency must be monthly, quarterly, or yearly.',
            'billing_type.in' => 'Billing type must be flat or employee.',
            'billing_month.required_unless' => 'Billing month is required for non-monthly billing frequencies.',
            'billing_date.between' => 'Billing date must be between 1 and 28.',
        ];
    }
}
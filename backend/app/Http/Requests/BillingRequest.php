<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BillingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'company_id' => 'required|exists:companies,id',
            'billing_frequency' => 'nullable|in:monthly,quarterly,yearly',
            'billing_type' => 'nullable|in:flat,employee',
            'cost' => 'required|numeric|min:0',
            'total' => 'required|numeric|min:0', // ← MAKE SURE THIS EXISTS

            'billing_month' => 'nullable|integer|between:1,12',
            'billing_date' => 'nullable|integer|between:1,31',
            'billing_due_days' => 'nullable|integer|min:1',
            'tax_percentage' => 'required|numeric|min:0|max:100',
            'invoice_notes' => 'nullable|string',

            // 'type' =>  'required|in:companies,resellers', 
        ];
    }


    public function messages()
    {
        return [
            'company_id.required' => 'Company selection is required',
            'company_id.exists' => 'Selected company does not exist',
            'billing_frequency.required' => 'Billing frequency is required',
            'billing_type.required' => 'Billing type is required',
            'cost.required' => 'Cost is required',
            'cost.numeric' => 'Cost must be a number',
            'billing_month.required' => 'Billing month is required',
            'billing_date.required' => 'Billing date is required',
            'total.required' => 'The total amount is required',
            'total.numeric' => 'The total must be a number',

        ];
    }
}
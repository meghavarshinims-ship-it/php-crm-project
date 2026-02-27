<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BulkTransferOpportunitiesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'opportunity_ids' => ['required', 'array', 'min:1'],
            'opportunity_ids.*' => [
                'required',
                Rule::exists('tenant.opportunities', 'id')->whereNull('deleted_at')
            ],
            'opportunity_stage_id' => [
                'required',
                Rule::exists('tenant.opportunity_stages', 'id')->whereNull('deleted_at')
            ],
        ];
    }
}

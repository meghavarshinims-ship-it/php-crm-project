<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateEmployeeOpportunitySettingsRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'listing' => 'required|array',
            'listing.*.field' => 'required|string',
            'listing.*.order' => 'required',
            'listing.*.in_listing' => 'required',
            'listing.*.fields_in_table' => 'required',
        ];
    }
}

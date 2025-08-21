<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class OpportunityStageRequest extends FormRequest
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
        $rules = [
            "name" => [
                "required",
                Rule::unique("tenant.opportunity_stages", "name")->whereNull("deleted_at"),
            ],
            // "is_contact_stage" => [
            //     "nullable",
            //     "boolean"
            // ]
        ];

        if ($this->isMethod('PUT')) {
            $rules['name'] = [
                'required',
                Rule::unique('tenant.opportunity_stages')
                    ->ignore($this->route('opportunity_stage')->id),
            ];
        }

        return $rules;
    }
}

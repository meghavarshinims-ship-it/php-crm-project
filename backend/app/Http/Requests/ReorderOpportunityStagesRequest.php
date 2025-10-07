<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReorderOpportunityStagesRequest extends FormRequest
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
            "pipline_id" => [
                "required",
                Rule::exists("tenant.opportunity_stages", "pipline_id")->whereNull("deleted_at")
            ],
            "order" => [
                "required", 
                "array"
            ],
            "order.*.id" => [
                "required",
                Rule::exists("tenant.opportunity_stages", "id")->whereNull("deleted_at")
            ],
            "order.*.order" => [
                "required",
                "integer",
                "min:1"
            ]
        ];
    }
}

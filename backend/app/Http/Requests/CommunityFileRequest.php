<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CommunityFileRequest extends FormRequest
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
            "type" => [
                "required",
                Rule::in(["Remove", "Update"])
            ],
            "collection_type" => [
                "required",
                Rule::in([
                    "logo",
                    "property_conditions_file",
                    "community_terms_file",
                    "ccnr",
                    "hoa_budget",
                ])
            ],
            "property_conditions_file" => [
                'nullable',
                'file',
                'max:2048'
            ],
            "community_terms_file" => [
                'nullable',
                'file',
                'max:2048'
            ],
            "ccnr" => [
                'nullable',
                'file',
                'max:2048'
            ],
            "hoa_budget" => [
                'nullable',
                'file',
                'max:2048'
            ],
            "logo" => [
                'nullable',
                'file',
                'mimes:jpg,png',
                'max:2048'
            ],
        ];
    }
}

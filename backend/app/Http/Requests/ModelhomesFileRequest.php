<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ModelhomesFileRequest extends FormRequest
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
                    "banner",
                    "elevation",
                    "floor_plan",
                    "photos",
                    "interior",
                ])
            ],
            "banner" => [
                'nullable',
                'file',
                'max:2048'
            ],
            "elevation" => [
                'nullable',
                'file',
                'max:2048'
            ],
            "floor_plan" => [
                'nullable',
                'file',
                'max:2048'
            ],
            "photos" => [
                'nullable',
                'file',
                'max:2048'
            ],
            "interior" => [
                'nullable',
                'file',
                'mimes:jpg,png',
                'max:2048'
            ],
        ];
    }
}

<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ContactTagRequest extends FormRequest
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
            'ids' => ["required", "array"],
            'ids.*' => ["required", Rule::exists("tenant.contacts", "id")->whereNull("deleted_at")],

            'tags' => ["required", "array"],
            'tags.*' => ["required", Rule::exists("tenant.tags", "id")->whereNull("deleted_at")],
        ];
    }
}

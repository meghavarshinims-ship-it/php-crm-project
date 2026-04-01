<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AddOpportunityDocumentRequest extends FormRequest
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
            'documents' => [
                'required',
                'array',
                'max:10', // restrict to maximum 10 files
            ],
            'documents.*' => [
                'required',
                'file',
                'max:266240', // max 40MB per file equivalent
            ],
        ];
    }
}

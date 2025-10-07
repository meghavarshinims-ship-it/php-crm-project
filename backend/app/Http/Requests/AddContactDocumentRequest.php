<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AddContactDocumentRequest extends FormRequest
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
                'max:5', // 👈 restrict to maximum 5 files
            ],
            'documents.*' => [
                'required',
                'file',
                'max:40960', // max 40MB per file
            ],
        ];
    }
}

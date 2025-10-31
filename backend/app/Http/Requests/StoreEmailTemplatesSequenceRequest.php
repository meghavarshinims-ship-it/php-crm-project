<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;

class StoreEmailTemplatesSequenceRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true; // ✅ Allow for now; handle auth in middleware if needed
    }

    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        return [
            'template_name' => 'required|string|max:255',
            'folder'        => 'nullable|string|max:100',
            'subject'       => 'required|string|max:255',
            'content'       => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'template_name.required' => 'The template name is required.',
            'template_name.string'   => 'The template name must be a string.',
            'template_name.max'      => 'The template name may not be greater than 255 characters.',

            'folder.string'          => 'The folder must be a string.',
            'folder.max'             => 'The folder may not be greater than 100 characters.',

            'subject.required'       => 'The subject is required.',
            'subject.string'         => 'The subject must be a string.',
            'subject.max'            => 'The subject may not be greater than 255 characters.',

            'content.string'         => 'The content must be a string.',
        ];
    }

    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => 'Validation errors',
            'errors'  => $validator->errors()
        ], 422));
    }
}

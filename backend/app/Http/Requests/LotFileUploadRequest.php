<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class LotFileUploadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'files' => 'required|array',
            'files.*' => 'required|file|max:10240', // 10MB max per file
            'collection_name' => 'required|in:design_documents,lot_images',
        ];
    }

    public function messages()
    {
        return [
            'files.required' => 'Files are required',
            'files.array' => 'Files must be an array',
            'files.*.required' => 'Each file is required',
            'files.*.max' => 'Each file size must not exceed 10MB',
            'collection_name.required' => 'File type is required',
            'collection_name.in' => 'File type must be either design_documents or lot_images',
        ];
    }
}
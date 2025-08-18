<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class MakeCallRequest extends FormRequest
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
            'contact_id' => 'required|exists:tenant.contacts,id',
            'to_number' => 'required|string|max:20',
            'from_number' => 'nullable|string|max:20',
            'record_call' => 'boolean',
            'twiml_url' => 'nullable|url',
            'notes' => 'nullable|string|max:1000',
        ];
    }
}

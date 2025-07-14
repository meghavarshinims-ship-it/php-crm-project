<?php

namespace App\Http\Requests;

use App\Models\Tenant\Contact;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateContactsStatusRequest extends FormRequest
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
            "status" => ["required", Rule::in([Contact::STATUS_PROTECT, Contact::STATUS_UNPROTECT])],

            'ids' => ["required", "array"],
            'ids.*' => [Rule::exists("tenant.contacts", "id")],
        ];
    }
}

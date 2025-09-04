<?php

namespace App\Http\Requests;

use App\Models\Tenant\Contact;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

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

    public function withValidator($validator)
    {
        $validator->after(function (Validator $validator) {
            $contactId = $this->contact_id;
            $contact = Contact::find($contactId);

            if ($contact->dnd_call) {
                $validator->errors()->add('contact_id', 'This contact is not allowed to receive Calls because of DND.');
            }
        });
    }
}

<?php

namespace App\Http\Requests;

use App\Models\Tenant\Contact;
use App\Models\Tenant\MessageLog;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class SendMessageRequest extends FormRequest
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
                "required", Rule::in([MessageLog::TYPE_SMS, MessageLog::TYPE_WHATSAPP]),
            ],
            'contact_id' => [
                "required", 
                Rule::exists("tenant.contacts", "id")->whereNotNull("phone_no"),
            ],
            "phone_no" => [
                "required",
                "string"
            ],
            "message" => [
                "required", "string"
            ]
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function (Validator $validator) {
            $contactId = $this->contact_id;
            $type = $this->type;

            if ($contactId && $type) {
                $contact = Contact::find($contactId);

                if ($contact) {
                    if ($type === MessageLog::TYPE_WHATSAPP && !$contact->send_whatsapp_sms) {
                        $validator->errors()->add('contact_id', 'This contact is not allowed to receive WhatsApp messages.');
                    }

                    if ($type === MessageLog::TYPE_SMS && !$contact->send_sms) {
                        $validator->errors()->add('contact_id', 'This contact is not allowed to receive SMS messages.');
                    }
                }
            }
        });
    }
}

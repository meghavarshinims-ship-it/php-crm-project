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
         $rules =  [
            "type" => [
                "required", Rule::in([MessageLog::TYPE_SMS, MessageLog::TYPE_WHATSAPP, MessageLog::TYPE_MMS]),
            ],
            'contact_id' => [
                "required", 
                Rule::exists("tenant.contacts", "id")->whereNotNull("phone_no"),
            ],
            "phone_no" => [
                "required",
                "string"
            ],
            
            "attachments.*" => [
                "nullable",
                "file",
                "mimes:jpg,jpeg,png,pdf,doc,docx,mp4,mp3,aac,wav",
                function ($attribute, $value, $fail) {
                    $mime = $value->getMimeType();
                    $size = $value->getSize();
                    if (str_starts_with($mime, 'image/') && $size > 5 * 1024 * 1024) {
                        $fail('Image must not exceed 5MB.');
                    } elseif (str_starts_with($mime, 'video/') && $size > 16 * 1024 * 1024) {
                        $fail('Video must not exceed 16MB.');
                    } elseif (str_starts_with($mime, 'audio/') && $size > 16 * 1024 * 1024) {
                        $fail('Audio must not exceed 16MB.');
                    } elseif (in_array($mime, ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']) && $size > 100 * 1024 * 1024) {
                        $fail('Document must not exceed 100MB.');
                    }
                }
            ],
        ];


        // For WhatsApp, either message or template_id is required
        if ($this->type === MessageLog::TYPE_WHATSAPP) {
            $rules['message'] = 'nullable|string';
            $rules['template_id'] = 'nullable|exists:tenant.whatsapp_templates,id';
            $rules['template_parameters'] = 'nullable|array';
        }else {
            // For SMS and MMS, message is required
            $rules['message'] = 'required|string';
        }

        return $rules;
    }

    public function withValidator($validator)
    {
        $validator->after(function (Validator $validator) {
            $contactId = $this->contact_id;
            $type = $this->type;

            if ($type === MessageLog::TYPE_SMS && $this->hasFile('attachments')) {
                $validator->errors()->add('attachments', 'Attachments are not allowed for SMS.');
            }

            if ($contactId && $type) {
                $contact = Contact::find($contactId);

                if ($contact) {
                    if ($type === MessageLog::TYPE_WHATSAPP && $contact->dnd_whatsapp) {
                        $validator->errors()->add('contact_id', 'This contact is not allowed to receive WhatsApp messages because of DND.');
                    }

                    if (($type === MessageLog::TYPE_SMS || $type === MessageLog::TYPE_MMS) && $contact->dnd_sms) {
                        $validator->errors()->add('contact_id', 'This contact is not allowed to receive SMS messages because of DND.');
                    }
                }
            }
        });
    }
}

<?php

namespace App\Http\Requests;

use App\Models\Tenant\Contact;
use App\Models\Tenant\Employee;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;
use Illuminate\Validation\Rule;

class EmailLogRequest extends FormRequest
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
            "contact_id" => [
                "required",
                Rule::exists("tenant.contacts", "id")->whereNull("deleted_at")
            ],
            "to_email" => [
                "required",
                //"email:rfc,dns",
            ],
            "from_email_address" => [
                "nullable",
                //"email:rfc,dns",
            ],
            "parent_id" => [
                "nullable",
                // Rule::exists("tenant.email_logs", "id")->whereNull("parent_id")->whereNull("deleted_at")
            ],
            'subject' => ["nullable", "string"],
            'body' => ["nullable", "string"],
            'cc' => ["nullable", "array"],
            'cc.*' => "email:rfc,dns",
            'bcc' => ["nullable", "array"],
            'bcc.*' => "email:rfc,dns",
            "attachments.*" => [
                'nullable',
                'file',
                'max:512000',
                'mimes:pdf,doc,docx,xls,xlsx,txt,csv,jpg,jpeg,png,gif,zip,rar,7z,mp4,mp3,webm,webp'
            ]
        ];
    }

    public function withValidator($validator)
    {
        
        $validator->after(function (Validator $validator) {
            $contactId = $this->contact_id;
            $contact = Contact::find($contactId);
            if ($contact->dnd_mail) {
                $validator->errors()->add('contact_id', 'This contact is not allowed to receive Email because of DND.');
            }
        });
    }

    public function getEmailLogPayload()
    {
        $user = $this->user();
       // $checkEmployee = (class_basename($user) == class_basename(Employee::class));

        if (!empty($user->email)) {
            $user = Employee::where('work_email', $user->email)->first();
        } else if (!empty($user->work_email)) {
            $user = Employee::where('work_email', $user->work_email)->first();
        }else{
            $user = Employee::first();
        }

        return collect($this->validated())
            ->except([
                "attachments"
            ])
            ->merge([
                "agent_id" => $user ? $user->id : null,
            ])
            ->toArray();
    }
}

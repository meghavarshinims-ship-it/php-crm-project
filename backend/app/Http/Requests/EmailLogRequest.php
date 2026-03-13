<?php

namespace App\Http\Requests;

use App\Models\Tenant\Contact;
use App\Models\Tenant\Employee;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;
use Illuminate\Validation\Rule;

class EmailLogRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'contact_id' => ['required'],
            'to_email' => ['required'],
            "from_email_address" => ["nullable", "email"],
            "parent_id" => ["nullable"],
            'subject' => ["nullable", "string"],
            'body' => ["nullable", "string"],
            'cc' => ["nullable", "array"],
            'cc.*' => "email",
            'bcc' => ["nullable", "array"],
            'bcc.*' => "email",
            "attachments.*" => [
                'nullable', 'file', 'max:512000',
                'mimes:pdf,doc,docx,xls,xlsx,txt,csv,jpg,jpeg,png,gif,zip,rar,7z,mp4,mp3,webm,webp'
            ]
        ];
    }

    public function withValidator($validator)
    {
        $validator->after(function (Validator $validator) {
            $contactIds = $this->contact_id ?? [];
            if (!is_array($contactIds)) {
                $contactIds = [$contactIds];
            }

            foreach ($contactIds as $contactId) {
                if (empty($contactId)) continue;
                $contact = Contact::find($contactId);
                if ($contact && $contact->dnd_mail) {
                    $validator->errors()->add(
                        'contact_id',
                        "Contact ID {$contactId} has DND enabled and cannot receive emails."
                    );
                }
            }
        });
    }

    public function getEmailLogPayload()
    {
        $user = $this->user();

        if (!empty($user->email)) {
            $user = Employee::where('work_email', $user->email)->first();
        } else if (!empty($user->work_email)) {
            $user = Employee::where('work_email', $user->work_email)->first();
        } else {
            $user = Employee::first();
        }

        // Use all() instead of validated() because this might be called on a 
        // manually instantiated request object which doesn't have a validator instance.
        $data = $this->all();

        // Handle array to string conversion for database storage
        if (isset($data['to_email']) && is_array($data['to_email'])) {
            $data['to_email'] = $data['to_email'][0] ?? null;
        }
        if (isset($data['contact_id']) && is_array($data['contact_id'])) {
            $data['contact_id'] = $data['contact_id'][0] ?? null;
        }

        return collect($data)
            ->except(['attachments', 'to_email[]', 'contact_id[]']) // Clean up potential array syntax from curl
            ->merge([
                "agent_id" => $user ? $user->id : null,
            ])
            ->toArray();
    }
}

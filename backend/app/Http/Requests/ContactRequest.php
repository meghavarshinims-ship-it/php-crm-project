<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ContactRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $contactId = $this->route('id') ?? null;

        return [
            'first_name'    => 'required|string|max:255',
            'last_name'     => 'required|string|max:255',
            'primary_email' => [
                'required',
                'email',
                'max:255',
                $contactId
                    ? 'unique:tenant.contacts,primary_email,' . $contactId
                    : 'unique:tenant.contacts,primary_email'
            ],
            'address'       => 'nullable|string|max:255',
            'mobile_no'     => 'nullable|string|max:30',
            'home_phone_no' => 'nullable|string|max:30',
            'work_phone_no' => 'nullable|string|max:30',
            'gender'        => 'nullable|in:male,female,other',
            'interest_level'=> 'nullable|string|max:255',
            'price_range'   => 'nullable|string|max:255',
            'tags'          => 'array',
            'tags.*'        => 'integer|exists:tenant.tags,id',
            'employees'     => 'array',
            'employees.*'   => 'integer|exists:tenant.employees,id',
            'secondary_contacts' => 'array',
            'secondary_contacts.*.first_name' => 'required|string|max:255',
            'secondary_contacts.*.last_name' => 'required|string|max:255',
            'secondary_contacts.*.relationship' => 'nullable|string|max:255',
            'secondary_contacts.*.mobile_no' => 'nullable|string|max:30',
            'secondary_contacts.*.home_phone_no' => 'nullable|string|max:30',
            'secondary_contacts.*.work_phone_no' => 'nullable|string|max:30',
            'secondary_contacts.*.gender' => 'nullable|in:male,female,other',
            'notes' => 'array',
            'notes.*.note' => 'required|string',
        ];
    }
}

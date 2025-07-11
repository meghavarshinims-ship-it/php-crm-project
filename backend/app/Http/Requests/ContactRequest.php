<?php

namespace App\Http\Requests;

use App\Models\Tenant\Contact;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ContactRequest extends FormRequest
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
        $rules = [
            "first_name" => ["required", "string", "max:255"],
            "last_name" => ["required", "string", "max:255"],
            "gender" => ["nullable", Rule::in([Contact::GENDER_FEMALE, Contact::GENDER_MALE, Contact::GENDER_OTHER])],
            "nick_name" => ["nullable", "string", "max:100"],
            "email" => [
                "nullable",
                "email:rfc,dns",
                Rule::unique("tenant.contacts", "email"),
            ],
            "phone_no" => [
                "nullable",
                "min:5",
                "regex:/^([0-9\s\-\+\(\)]*)$/",
            ],
            "status" => ["required", Rule::in([Contact::STATUS_PROTECT, Contact::STATUS_UNPROTECT])],
            "sell_through" => ["nullable", "boolean"],
            "lease_through" => ["nullable", "boolean"],
            "password" => ["nullable", "min:8", "max:30"],
            "home_phone_no" => ["required", "min:5", "regex:/^([0-9\s\-\+\(\)]*)$/"],
            "address" => ["nullable", "string", "max:500"],
            "office_no" => ["required", "string", "max:30"],
            "city_id" => ["nullable", Rule::exists("tenant.cities", "id")],
            "country_id" => ["nullable", Rule::exists("tenant.countries", "id")],
            "state_id" => ["nullable", Rule::exists("tenant.states", "id")],
            "zip_code" => ["nullable", "string", "max:30"],
            "price_range_id" => ["nullable", Rule::exists("tenant.price_ranges", "id")],
            "financial_fit" => ["nullable", "boolean"],

            'communities' => ["nullable", "array"],
            'communities.*' => ["nullable", Rule::exists("tenant.communities", "id")],

            'tags' => ["nullable", "array"],
            'tags.*' => ["nullable", Rule::exists("tenant.tags", "id")],

            'cities' => ["nullable", "array"],
            'cities.*' => ["nullable", Rule::exists("tenant.cities", "id")],

            'regions' => ["nullable", "array"],
            'regions.*' => ["nullable", Rule::exists("tenant.regions", "id")],

            'home_designs' => ["nullable", "array"],
            'home_designs.*' => ["nullable", Rule::exists("tenant.home_designs", "id")],

            //Secondary contacts
            "secondary_contacts" => ["nullable", "array"],
            "secondary_contacts.first_name" => ["required_with:secondary_contacts.*.last_name", "string", "max:255"],
            "secondary_contacts.last_name" => ["required_with:secondary_contacts.*.first_name", "string", "max:255"],
            "secondary_contacts.relationship" => ["nullable", "string", "max:50"],
            "secondary_contacts.email" => ["nullable", "email:rfc,dns"],
            "secondary_contacts.mobile_no" => ["nullable", "min:5", "regex:/^([0-9\s\-\+\(\)]*)$/"],
            
            //Realtor Infos
            "realtor_infos" => ["nullable", "array"],
            "realtor_infos.is_preferred_realtor" => ["nullable", "boolean"],
            "realtor_infos.realtor_id" => ["nullable", Rule::exists("tenant.realtors", "id")],
            "realtor_infos.first_name" => ["nullable", "string", "max:255"],
            "realtor_infos.last_name" => ["nullable", "string", "max:255"],
            "realtor_infos.brokerage" => ["nullable", "string", "max:255"],
            "realtor_infos.email" => ["nullable", "email:rfc,dns"],
            "realtor_infos.mobile_no" => ["nullable", "min:5", "regex:/^([0-9\s\-\+\(\)]*)$/"],
            "realtor_infos.comment" => ["nullable", "min:5", "max:500"],
        ];

        if ($this->isMethod('POST')) {
            $rules['profile_picture'] = [
                'nullable',
                'file',
                'mimes:jpg,png',
                'max:2048'
            ];
        }

        if ($this->isMethod('PUT')) {
            $rules['email'] = [
                'nullable',
                'email:rfc,dns',
                Rule::unique('tenant.contacts')
                    ->ignore($this->route('contact')->id),
            ];
        }

        return $rules;
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            if (empty($this->email) && empty($this->phone_no)) {
                $validator->errors()->add('email', 'Either email or phone number is required.');
                $validator->errors()->add('phone_no', 'Either email or phone number is required.');
            }
        });
    }

    public function getContactPayload()
    {
        return collect($this->validated())
            ->only([
                "first_name",
                "last_name",
                "gender",
                "nick_name",
                "email",
                "phone_no",
                "password",
                "home_phone_no",
                "address",
                "office_no",
                "city_id",
                "country_id",
                "state_id",
                "zip_code",
                "price_range_id",
                "financial_fit",
                "status",
                "sell_through",
                "lease_through",
            ])
            ->toArray();
    }
}

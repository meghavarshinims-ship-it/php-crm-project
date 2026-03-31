<?php

namespace App\Http\Requests;

use App\Enums\ContactHomeTypeEnum;
use App\Enums\PriorityEnum;
use App\Enums\SecondaryContactRealtionshipEnum;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Employee;
use App\Models\Tenant\LeadSource;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Models\Tenant\Customfields\CustomFolderField;
use App\Enums\CustomFolderType;

class ContactRequest extends FormRequest
{
    protected function prepareForValidation()
    {
        if ($this->has('custom_fields') && is_string($this->custom_fields)) {
            $decoded = json_decode($this->custom_fields, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $this->merge(['custom_fields' => $decoded]);
            }
        }

        if ($this->has('secondary_contacts') && is_string($this->secondary_contacts)) {
            $decoded = json_decode($this->secondary_contacts, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $this->merge(['secondary_contacts' => $decoded]);
            }
        }

        if ($this->has('realtor_infos') && is_string($this->realtor_infos)) {
            $decoded = json_decode($this->realtor_infos, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $this->merge(['realtor_infos' => $decoded]);
            }
        }
        
        // Sanitize phone numbers that are just country codes (<= 4 digits) to null
        foreach (['phone_no', 'home_phone_no', 'office_no'] as $field) {
            if ($this->has($field) && is_string($this->input($field))) {
                $val = trim($this->input($field));
                $digits = preg_replace('/[^0-9]/', '', $val);
                if (strlen($digits) <= 4) {
                    $this->merge([$field => null]);
                }
            }
        }

    }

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
        $contact_created_from_opportunity = $this->input('contact_created_from_opportunity');
        if(!empty($this->input('source_id'))){
            $lead_source = LeadSource::where('id', $this->input('source_id'))->first();
            $this->merge([
                'source' => $lead_source->name
            ]);
        }else{
            $this->merge([
                'source' => null
            ]);
        }
        if(isset($contact_created_from_opportunity)==false){
            $rules = [
                "first_name" => ["required", "string", "max:255"],
                "last_name" => ["nullable", "string", "max:255"],
                "gender" => ["nullable", Rule::in([Contact::GENDER_FEMALE, Contact::GENDER_MALE, Contact::GENDER_OTHER])],
                "nick_name" => ["nullable", "string", "max:100"],
                "email" => [
                    // "required_without:phone_no",
                    "nullable",
                    "email:rfc,dns",
                    Rule::unique("tenant.contacts", "email")->whereNull("deleted_at"),
                ],
                "phone_no" => [
                    // "required_without:email",
                    "nullable",
                    // "min:5",
                    // 'regex:/^\(\d{3}\) \d{3}-\d{4}$/',
                    Rule::unique("tenant.contacts", "phone_no")->whereNull("deleted_at"),
                ],
                "phone_number_country_code" => [
                    "nullable"
                ],
                "home_phone_no" => [
                    "nullable", 
                    // "min:5", 
                    // 'regex:/^\(\d{3}\) \d{3}-\d{4}$/'
                ],
                "home_phone_number_country_code" => ["nullable"],
                "status" => ["nullable", Rule::in([Contact::STATUS_PROTECT, Contact::STATUS_UNPROTECT])],
                "owner_id" => ["nullable", Rule::exists("tenant.employees", "id")->whereNull("deleted_at")],
                "sell_through" => ["nullable", "boolean"],
                "lease_through" => ["nullable", "boolean"],
                "password" => ["nullable", "min:8", "max:30"],
                "address" => ["nullable", "string", "max:500"],
                "office_no" => ["nullable", "string", "max:30"],
                "city_id" => ["nullable", Rule::exists("cities", "id")],
                "country_id" => ["nullable", Rule::exists("countries", "id")],
                "state_id" => ["nullable", Rule::exists("states", "id")],
                "timezone_id" => ["nullable", Rule::exists("timezones", "id")],
                "zip_code" => ["nullable", "string", "max:30"],
                "latitude" => ["nullable", "numeric", "between:-90,90"],
                "longitude" => ["nullable", "numeric", "between:-180,180"],
                "geo_status" => ["nullable", "string", "in:pending,success,failed"],
                "price_range_id" => ["nullable", Rule::exists("tenant.price_ranges", "id")->whereNull("deleted_at")],
                "financial_fit" => ["nullable", "boolean"],
                "description" => ["nullable"],
                "dob" => ["nullable"],
                "home_type" => ["nullable", Rule::in([
                    ContactHomeTypeEnum::HOME_TYPE_APPARTMENT,
                    ContactHomeTypeEnum::HOME_TYPE_SINGLE_HOME,
                    ContactHomeTypeEnum::HOME_TYPE_COTTAGE_HOME,
                ])],
                // "social_reference_id" => ["nullable", Rule::exists("tenant.social_references", "id")->whereNull("deleted_at")],
                "social_reference" => [
                    "nullable",
                    "max:180"
                ],
                "business_name" => [
                    "nullable",
                    "max:180"
                ],
                "industry" => [
                    "nullable",
                    "max:180"
                ],
                "company_size" => [
                    "nullable",
                    "max:180"
                ],
                'project_deadline' => ['nullable', 'date'],
                "bedrooms" => ["nullable"],
                "job_title" => ["nullable"],
                "facebook_url" => ["nullable", "url"],
                "instagram_url" => ["nullable", "url"],
                "linkedin_url" => ["nullable", "url"],
                "estimated_move_in" => ['nullable', 'date'],
                "additional_information" => ["nullable"],
                "no_of_people" => ["nullable", 'integer'],
                "business_email" => [
                    "nullable",
                    "email:rfc,dns"
                ],
                "is_email_subscribed" => ["nullable", "boolean"],
                "is_message_subscribed" => ["nullable", "boolean"],
                "first_contact_date" => ["nullable", 'date'],
                "second_contact_date" => ["nullable", 'date'],
                "currently_renting" => ["nullable", "boolean"],
                "no_of_children" => ["nullable", 'integer'],
                "pipline_id" => ["nullable", Rule::exists("tenant.piplines", "id")->whereNull("deleted_at")],
                "dnd_whatsapp" => ["nullable", "boolean"],
                "dnd_sms" => ["nullable", "boolean"],
                "dnd_call" => ["nullable", "boolean"],
                "dnd_mail" => ["nullable", "boolean"],
                "priority" => ["nullable", Rule::in([
                    PriorityEnum::PRIORITY_HIGH,
                    PriorityEnum::PRIORITY_MEDIUM,
                    PriorityEnum::PRIORITY_LOW,
                    PriorityEnum::PRIORITY_HIDE,
                    PriorityEnum::PRIORITY_TRANSFERRED,
                ])],
                "home_budget" => [
                    "nullable",
                    "string"
                ],
                "intend_to_buy" => [
                    "nullable",
                    "string"
                ],
                "employer_name" => [
                    "nullable",
                    "string"
                ],
                "special_instruction" => [
                    "nullable",
                    "string"
                ],
                "source" => [
                    "nullable",
                    "string"
                ],
                'source_id' => [
                    'nullable',
                    Rule::exists('tenant.lead_sources', 'id')->whereNull('deleted_at'),
                ],

                'communities' => ["nullable", "array"],
                'communities.*' => ["nullable", Rule::exists("tenant.communities", "id")->whereNull("deleted_at")],

                'tags' => ["nullable", "array"],
                'tags.*' => ["nullable", Rule::exists("tenant.tags", "id")->whereNull("deleted_at")],

                'home_requirements' => ["nullable", "array"],
                'home_requirements.*' => ["nullable", Rule::exists("tenant.home_requirements", "id")->whereNull("deleted_at")],

                'cities' => ["nullable", "array"],
                'cities.*' => ["nullable", Rule::exists("cities", "id")],

                'regions' => ["nullable", "array"],
                'regions.*' => ["nullable", Rule::exists("tenant.regions", "id")->whereNull("deleted_at")],

                'home_designs' => ["nullable", "array"],
                'home_designs.*' => ["nullable", Rule::exists("tenant.home_designs", "id")->whereNull("deleted_at")],

                'followers' => ["nullable", "array"],
                'followers.*' => ["nullable", Rule::exists("tenant.employees", "id")->whereNull("deleted_at")],

                //Secondary contacts
                "secondary_contacts" => ["nullable", "array"],
                "secondary_contacts.first_name" => ["nullable", "string", "max:255"],
                "secondary_contacts.last_name" => ["nullable", "string", "max:255"],
                "secondary_contacts.relationship" => ["nullable", Rule::in([
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_SPOUSE,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_CHILD,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_PARENT,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_GRANDPARENT,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_FRIEND,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_FIANCEE,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_PARTNER,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_REALTOR,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_OTHER,
                ])],
                "secondary_contacts.email" => ["nullable", "email:rfc,dns"],
                "secondary_contacts.notes" => ["nullable"],
                "secondary_contacts.mobile_no" => ["nullable", "min:5"],
                
                //Realtor Infos
                "realtor_infos" => ["nullable", "array"],
                "realtor_infos.is_preferred_realtor" => ["nullable", "boolean"],
                "realtor_infos.realtor_id" => ["nullable", Rule::exists("tenant.realtors", "id")->whereNull("deleted_at")],
                "realtor_infos.first_name" => ["nullable", "string", "max:255"],
                "realtor_infos.last_name" => ["nullable", "string", "max:255"],
                "realtor_infos.brokerage" => ["nullable", "string", "max:255"],
                "realtor_infos.email" => ["nullable", "email:rfc,dns"],
                "realtor_infos.mobile_no" => ["nullable", "min:5"],
                "realtor_infos.comment" => ["nullable", "min:5", "max:500"],
                "custom_fields" => ["nullable", "array"],
            ];
        }else{
            $rules = [
                "first_name" => ["required", "string", "max:255"],
                "last_name" => ["nullable", "string", "max:255"],
                "gender" => ["nullable", Rule::in([Contact::GENDER_FEMALE, Contact::GENDER_MALE, Contact::GENDER_OTHER])],
                "nick_name" => ["nullable", "string", "max:100"],
                "email" => [
                    // "required_without:phone_no",
                    "nullable"
                ],
                "phone_no" => [
                    // "required_without:email",
                    "nullable"
                ],
                "phone_number_country_code" => [
                    "nullable"
                ],
                "home_phone_no" => [
                    "nullable"
                    // 'regex:/^\(\d{3}\) \d{3}-\d{4}$/'
                ],
                "home_phone_number_country_code" => ["nullable"],
                "status" => ["nullable"],
                "owner_id" => ["nullable"],
                "sell_through" => ["nullable", "boolean"],
                "lease_through" => ["nullable", "boolean"],
                "password" => ["nullable", "min:8", "max:30"],
                "address" => ["nullable", "string", "max:500"],
                "office_no" => ["nullable", "string", "max:30"],
                "city_id" => ["nullable", Rule::exists("cities", "id")],
                "country_id" => ["nullable", Rule::exists("countries", "id")],
                "state_id" => ["nullable", Rule::exists("states", "id")],
                "timezone_id" => ["nullable", Rule::exists("timezones", "id")],
                "zip_code" => ["nullable", "string", "max:30"],
                "latitude" => ["nullable", "numeric", "between:-90,90"],
                "longitude" => ["nullable", "numeric", "between:-180,180"],
                "price_range_id" => ["nullable", Rule::exists("tenant.price_ranges", "id")->whereNull("deleted_at")],
                "financial_fit" => ["nullable", "boolean"],
                "description" => ["nullable"],
                "dob" => ["nullable"],
                "home_type" => ["nullable", Rule::in([
                    ContactHomeTypeEnum::HOME_TYPE_APPARTMENT,
                    ContactHomeTypeEnum::HOME_TYPE_SINGLE_HOME,
                    ContactHomeTypeEnum::HOME_TYPE_COTTAGE_HOME,
                ])],
                // "social_reference_id" => ["nullable", Rule::exists("tenant.social_references", "id")->whereNull("deleted_at")],
                "social_reference" => [
                    "nullable",
                    "max:180"
                ],
                "business_name" => [
                    "nullable",
                    "max:180"
                ],
                "industry" => [
                    "nullable",
                    "max:180"
                ],
                "company_size" => [
                    "nullable",
                    "max:180"
                ],
                'project_deadline' => ['nullable', 'date'],
                "bedrooms" => ["nullable"],
                "job_title" => ["nullable"],
                "facebook_url" => ["nullable", "url"],
                "instagram_url" => ["nullable", "url"],
                "linkedin_url" => ["nullable", "url"],
                "estimated_move_in" => ['nullable', 'date'],
                "additional_information" => ["nullable"],
                "no_of_people" => ["nullable", 'integer'],
                "business_email" => [
                    "nullable",
                    "email:rfc,dns"
                ],
                "is_email_subscribed" => ["nullable", "boolean"],
                "is_message_subscribed" => ["nullable", "boolean"],
                "first_contact_date" => ["nullable", 'date'],
                "second_contact_date" => ["nullable", 'date'],
                "currently_renting" => ["nullable", "boolean"],
                "no_of_children" => ["nullable", 'integer'],
                "pipline_id" => ["nullable", Rule::exists("tenant.piplines", "id")->whereNull("deleted_at")],
                "dnd_whatsapp" => ["nullable", "boolean"],
                "dnd_sms" => ["nullable", "boolean"],
                "dnd_call" => ["nullable", "boolean"],
                "dnd_mail" => ["nullable", "boolean"],
                "priority" => ["nullable", Rule::in([
                    PriorityEnum::PRIORITY_HIGH,
                    PriorityEnum::PRIORITY_MEDIUM,
                    PriorityEnum::PRIORITY_LOW,
                    PriorityEnum::PRIORITY_HIDE,
                    PriorityEnum::PRIORITY_TRANSFERRED,
                ])],
                "home_budget" => [
                    "nullable",
                    "string"
                ],
                "intend_to_buy" => [
                    "nullable",
                    "string"
                ],
                "employer_name" => [
                    "nullable",
                    "string"
                ],
                "special_instruction" => [
                    "nullable",
                    "string"
                ],
                "source" => [
                    "nullable",
                    "string"
                ],
                'source_id' => [
                    'nullable',
                    Rule::exists('tenant.lead_sources', 'id')->whereNull('deleted_at'),
                ],

                'communities' => ["nullable", "array"],
                'communities.*' => ["nullable", Rule::exists("tenant.communities", "id")->whereNull("deleted_at")],

                'tags' => ["nullable", "array"],
                'tags.*' => ["nullable", Rule::exists("tenant.tags", "id")->whereNull("deleted_at")],

                'home_requirements' => ["nullable", "array"],
                'home_requirements.*' => ["nullable", Rule::exists("tenant.home_requirements", "id")->whereNull("deleted_at")],

                'cities' => ["nullable", "array"],
                'cities.*' => ["nullable", Rule::exists("cities", "id")],

                'regions' => ["nullable", "array"],
                'regions.*' => ["nullable", Rule::exists("tenant.regions", "id")->whereNull("deleted_at")],

                'home_designs' => ["nullable", "array"],
                'home_designs.*' => ["nullable", Rule::exists("tenant.home_designs", "id")->whereNull("deleted_at")],

                'followers' => ["nullable", "array"],
                'followers.*' => ["nullable", Rule::exists("tenant.employees", "id")->whereNull("deleted_at")],

                //Secondary contacts
                "secondary_contacts" => ["nullable", "array"],
                "secondary_contacts.first_name" => ["nullable", "string", "max:255"],
                "secondary_contacts.last_name" => ["nullable", "string", "max:255"],
                "secondary_contacts.relationship" => ["nullable", Rule::in([
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_SPOUSE,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_CHILD,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_PARENT,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_GRANDPARENT,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_FRIEND,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_FIANCEE,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_PARTNER,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_REALTOR,
                    SecondaryContactRealtionshipEnum::RELATIONSHIP_OTHER,
                ])],
                "secondary_contacts.email" => ["nullable", "email:rfc,dns"],
                "secondary_contacts.notes" => ["nullable"],
                "secondary_contacts.mobile_no" => ["nullable", "min:5"],
                
                //Realtor Infos
                "realtor_infos" => ["nullable", "array"],
                "realtor_infos.is_preferred_realtor" => ["nullable", "boolean"],
                "realtor_infos.realtor_id" => ["nullable", Rule::exists("tenant.realtors", "id")->whereNull("deleted_at")],
                "realtor_infos.first_name" => ["nullable", "string", "max:255"],
                "realtor_infos.last_name" => ["nullable", "string", "max:255"],
                "realtor_infos.brokerage" => ["nullable", "string", "max:255"],
                "realtor_infos.email" => ["nullable", "email:rfc,dns"],
                "realtor_infos.mobile_no" => ["nullable", "min:5"],
                "realtor_infos.comment" => ["nullable", "min:5", "max:500"],
                "custom_fields" => ["nullable", "array"],
            ];
        }
        

        if ($this->isMethod('POST')) {
            $rules['profile_picture'] = [
                'nullable',
                'file',
                'mimes:jpg,png',
                'max:2048'
            ];
            $rules["documents.*"] = [
                'nullable',
                'file',
                'max:2048'
            ];
        }

        if ($this->isMethod('PUT')) {
            // On UPDATE: ignore the current contact's own record so their existing
            // email/phone doesn't trigger a "duplicate" error.
            // Also exclude soft-deleted contacts from uniqueness checks.
            $contactId = $this->route('contact')?->id;

            $rules['email'] = [
                'nullable',
                'email:rfc,dns',
                Rule::unique('tenant.contacts', 'email')
                    ->whereNull('deleted_at')
                    ->ignore($contactId),
            ];

            $rules['phone_no'] = [
                'nullable',
                Rule::unique('tenant.contacts', 'phone_no')
                    ->whereNull('deleted_at')
                    ->ignore($contactId),
            ];

            $rules['is_email_verified']          = ['nullable', 'boolean'];
            $rules['is_business_email_verified'] = ['nullable', 'boolean'];
        }

        // Dynamic Custom Fields Validation
        $customFields = CustomFolderField::whereHas('customFolder', function($q) {
            $q->where('type', CustomFolderType::CONTACT);
        })->where('deletable', true)->get();
        foreach ($customFields as $field) {
            $fieldRules = [];
            $fieldData = is_string($field->fields) ? json_decode($field->fields, true) : $field->fields;

            if (!empty($fieldData['required'])) {
                $fieldRules[] = 'required';
            } else {
                $fieldRules[] = 'nullable';
            }

            if (!empty($fieldData['input_type'])) {
                switch ($fieldData['input_type']) {
                    case 'email':
                        $fieldRules[] = 'email';
                        break;
                    case 'number':
                        $fieldRules[] = 'numeric';
                        break;
                    case 'date':
                        $fieldRules[] = 'date';
                        break;
                }
            }

            $rules["custom_fields." . $field->key] = $fieldRules;
        }

        return $rules;
    }

    public function getContactPayload()
    {
        $user = $this->user();
        $validated = collect($this->validated());

        $nativeFields = [
            "first_name", "last_name", "gender", "nick_name", "email", "phone_no", "password",
            "home_phone_no", "address", "office_no", "city_id", "country_id", "state_id",
            "timezone_id", "zip_code", "price_range_id", "financial_fit", "status",
            "sell_through", "lease_through", "description", "home_type", "social_reference",
            "business_name", "industry", "company_size", "project_deadline", "bedrooms",
            "job_title", "facebook_url", "instagram_url", "linkedin_url", "estimated_move_in",
            "additional_information", "no_of_people", "business_email", "is_email_subscribed",
            "is_message_subscribed", "first_contact_date", "second_contact_date", "currently_renting",
            "no_of_children", "pipline_id", "dnd_whatsapp", "dnd_sms", "dnd_call", "dnd_mail",
            "priority", "home_budget", "intend_to_buy", "employer_name", "special_instruction",
            "phone_number_country_code", "home_phone_number_country_code", "is_email_verified",
            "is_business_email_verified", "source", "source_id", "dob", "owner_id", "latitude", "longitude", "geo_status"
        ];

        $payload = $validated->only($nativeFields)->toArray();

        // Query which fields are actually defined in the custom folder fields table (filtering by deletable as per snippet)
        $definedFields = CustomFolderField::whereHas('customFolder', function($q) {
            $q->where('type', CustomFolderType::CONTACT);
        })->where('deletable', true)->pluck('key')->toArray();

        $customFieldsPayload = [];
        
        // 1. Check top-level request for defined keys
        foreach ($definedFields as $key) {
            if ($this->has($key)) {
                $customFieldsPayload[$key] = $this->input($key);
            }
        }

        // 2. Check the explicit 'custom_fields' array for defined keys
        if ($this->has('custom_fields') && is_array($this->custom_fields)) {
            foreach ($this->custom_fields as $key => $value) {
                if (in_array($key, $definedFields)) {
                    $customFieldsPayload[$key] = $value;
                }
            }
        }

        $payload['custom_fields'] = !empty($customFieldsPayload) ? $customFieldsPayload : null;

        return $payload;
    }
}

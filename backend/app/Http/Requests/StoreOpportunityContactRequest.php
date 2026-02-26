<?php

namespace App\Http\Requests;

use App\Enums\PriorityEnum;
use App\Models\Tenant\Opportunity;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Models\Tenant\Customfields\CustomFolderField;
use App\Enums\CustomFolderType;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;

class StoreOpportunityContactRequest extends OpportunityRequest
{
    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        if (is_string($this->custom_fields)) {
            $this->merge([
                'custom_fields' => json_decode($this->custom_fields, true),
            ]);
        }

        if ($this->source_id) {
            $lead_source = \App\Models\Tenant\LeadSource::find($this->source_id);
            if ($lead_source) {
                $this->merge(['source' => $lead_source->name]);
            }
        } elseif ($this->opportunity_source && is_numeric($this->opportunity_source)) {
            $lead_source = \App\Models\Tenant\LeadSource::find($this->opportunity_source);
            if ($lead_source) {
                $this->merge(['source' => $lead_source->name]);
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
     */
    public function rules(): array
    {
        $rules = [
            "contact_id" => [
                "nullable",
                Rule::exists("tenant.contacts", "id")->whereNull("deleted_at"),
            ],
            "first_name" => [
                "required_without:contact_id",
                "nullable",
                "string",
                "max:255"
            ],
            "last_name" => [
                "nullable",
                "string",
                "max:255"
            ],
            "email" => [
                "nullable",
                "required_without:phone_no",
                "email:rfc,dns",
            ],
            "phone_no" => [
                "nullable",
                "required_without:email",
            ],
            "country_code" => [
                "nullable",
                "max:30"
            ],
            "opportunity_name" => [
                "required"
            ],
            "opportunity_stage_id" => ["nullable", Rule::exists("tenant.opportunity_stages", "id")->whereNull("deleted_at")],
            "opportunity_status_id" => ["nullable", Rule::exists("tenant.opportunity_statuses", "id")->whereNull("deleted_at")],
            "owner_id" => ["nullable", Rule::exists("tenant.employees", "id")->whereNull("deleted_at")],
            "business_name" => ["nullable"],
            "opportunity_value" => ["nullable", "min:0"],
            "opportunity_source" => ["nullable"],
            "date" => [
                "nullable",
                "date",
                "after_or_equal:today"
            ],
            "time" => [
                "nullable",
                "date_format:H:i"
            ],
            "meeting_location" => [
                "nullable",
            ],
            "appointment_title" => [
                "nullable",
            ],
            'source_id' => [
                'nullable',
                Rule::exists('tenant.lead_sources', 'id')->whereNull('deleted_at'),
            ],
            "employee_id" => ["nullable", Rule::exists("tenant.employees", "id")->whereNull("deleted_at")],

            // New fields
            "pipline_id" => ["nullable", Rule::exists("tenant.piplines", "id")->whereNull("deleted_at")],
            "source" => ["nullable", "string"],
            "industry_type_id" => ["nullable", Rule::exists("tenant.industry_types", "id")->whereNull("deleted_at")],
            "industry_id" => ["nullable", Rule::exists("tenant.industries", "id")->whereNull("deleted_at")],
            "interested_id" => ["nullable", Rule::exists("tenant.interested", "id")->whereNull("deleted_at")],
            "follow_up_id" => ["nullable", Rule::exists("tenant.follow_ups", "id")->whereNull("deleted_at")],
            "priority" => ["nullable", Rule::in([
                PriorityEnum::PRIORITY_HIGH,
                PriorityEnum::PRIORITY_MEDIUM,
                PriorityEnum::PRIORITY_LOW,
                PriorityEnum::PRIORITY_HIDE,
                PriorityEnum::PRIORITY_TRANSFERRED,
            ])],

            'tags' => ["nullable", "array"],
            'tags.*' => ["nullable", Rule::exists("tenant.tags", "id")->whereNull("deleted_at")],

            'followers' => ["nullable", "array"],
            "additional_contact_ids" => ["nullable", "array"],
            "additional_contact_ids.*" => ["nullable", Rule::exists("tenant.contacts", "id")->whereNull("deleted_at")],
            "expected_closing_date" => ["nullable", "date"],
            "estimated_move_in" => ["nullable", "date"],
            'followers.*' => ["nullable", Rule::exists("tenant.employees", "id")->whereNull("deleted_at")],
            'custom_fields' => ['nullable', 'array'],
        ];

        // Dynamic Custom Fields Validation
        $customFields = CustomFolderField::whereHas('customFolder', function ($q) {
            $q->where('type', CustomFolderType::OPPORTUNITY);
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

    public function getOpportunityPayload()
    {
        $user = $this->user();
        $order = Opportunity::where("opportunity_stage_id", $this->opportunity_stage_id)->latest('id')->value('order') + 1;

        $validated = collect($this->validated());

        $nativeFields = [
            "contact_id",
            "email",
            "phone_no",
            "country_code",
            "opportunity_name",
            "opportunity_stage_id",
            "opportunity_status_id",
            "owner_id",
            "business_name",
            "opportunity_value",
            "opportunity_source",
            "date",
            "time",
            "meeting_location",
            "appointment_title",
            "source_id",
            "employee_id",
            "pipline_id",
            "source",
            "industry_type_id",
            "industry_id",
            "interested_id",
            "follow_up_id",
            "priority",
            "expected_closing_date",
            "estimated_move_in",
            "order"
        ];

        $payload = $validated->only($nativeFields)->map(function ($value) {
            return $value === "" ? null : $value;
        })->toArray();

        $definedFields = CustomFolderField::whereHas('customFolder', function ($q) {
            $q->where('type', CustomFolderType::OPPORTUNITY);
        })->where('deletable', true)->pluck('key')->toArray();

        $customFieldsPayload = [];

        foreach ($definedFields as $key) {
            if ($this->has($key)) {
                $val = $this->input($key);
                $customFieldsPayload[$key] = ($val === "") ? null : $val;
            }
        }

        if ($this->has('custom_fields') && is_array($this->custom_fields)) {
            foreach ($this->custom_fields as $key => $value) {
                if (in_array($key, $definedFields)) {
                    $customFieldsPayload[$key] = ($value === "") ? null : $value;
                }
            }
        }

        $payload['custom_fields'] = !empty($customFieldsPayload) ? $customFieldsPayload : null;

        return collect($payload)
            ->merge([
                "order" => $order,
                "owner_id" => $this->owner_id ?? $user->id,
            ])
            ->toArray();
    }

    public function messages(): array
    {
        return [
            'email.required_without' => 'Either Email Address or Primary Number is required.',
            'phone_no.required_without' => 'Either Email Address or Primary Number is required.',
        ];
    }

    /**
     * Handle a failed validation attempt.
     *
     * @param  \Illuminate\Contracts\Validation\Validator  $validator
     * @return void
     *
     * @throws \Illuminate\Http\Exceptions\HttpResponseException
     */
    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(
            response()->json([
                'success' => false,
                'status_code' => 422,
                'message' => 'Validation failed.',
                'errors' => $validator->errors(),
            ], 422)
        );
    }
}

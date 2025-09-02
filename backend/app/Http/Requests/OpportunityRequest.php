<?php

namespace App\Http\Requests;

use App\Enums\PriorityEnum;
use App\Models\Tenant\Opportunity;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class OpportunityRequest extends FormRequest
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
            "contact_id" => [
                "required",
                Rule::exists("tenant.contacts", "id")->whereNull("deleted_at"),
            ],
            "email" => [
                "required",
                "email:rfc,dns",
                Rule::unique("tenant.opportunities", "email")->whereNull("deleted_at"),
                Rule::unique('tenant.contacts',  "email")
                    ->whereNull("deleted_at")
                    ->ignore($this->contact_id),
            ],
            "phone_no" => [
                "nullable",
                'regex:/^\(\d{3}\) \d{3}-\d{4}$/',
                Rule::unique("tenant.opportunities", "phone_no")->whereNull("deleted_at"),
                Rule::unique('tenant.contacts', "phone_no")
                    ->whereNull("deleted_at")
                    ->ignore($this->contact_id),
            ],
            "opportunity_name" => [
                "required"
            ],
            "opportunity_stage_id" => ["nullable", Rule::exists("tenant.opportunity_stages", "id")->whereNull("deleted_at")],
            "opportunity_status_id" => ["nullable", Rule::exists("tenant.opportunity_statuses", "id")->whereNull("deleted_at")],
            "owner_id" => ["required", Rule::exists("tenant.employees", "id")->whereNull("deleted_at")],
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
            'followers.*' => ["nullable", Rule::exists("tenant.employees", "id")->whereNull("deleted_at")],
        ];

        if ($this->isMethod('PUT')) {
            $rules['email'] = [
                'nullable',
                'email:rfc,dns',
                Rule::unique('tenant.opportunities')
                    ->ignore($this->route('opportunity')->id),
                Rule::unique('tenant.contacts',  "email")
                    ->ignore($this->contact_id),
            ];

            $rules['phone_no'] = [
                "nullable",
                'regex:/^\(\d{3}\) \d{3}-\d{4}$/',
                Rule::unique("tenant.opportunities", "phone_no")
                    ->whereNull("deleted_at")
                    ->ignore($this->route('opportunity')->id),
                Rule::unique('tenant.contacts', "phone_no")
                    ->ignore($this->contact_id),
            ];

            $rules["attachments.*"] = [
                "nullable",
                'file',
                'max:2048'
            ];
        }

        return $rules;
    }

    public function getOpportunityPayload()
    {
        if ($this->isMethod('PUT')) {
            $order = $this->getOrderForPutRequest();
        } else {
            $order = $this->getOrderForPostRequest();
        }

        return collect($this->validated())
            ->except([
                "tags",
                "followers",
                "attachments",
            ])
            ->merge([
                "order" => $order,
            ])
            ->toArray();
    }

    public function getOrderForPostRequest()
    {
        $opportunityStageId = $this->opportunity_stage_id;

        if ($opportunityStageId) {
            return Opportunity::where("opportunity_stage_id", $this->opportunity_stage_id)->latest('id')->value('order') + 1;
        }

        return 0;
    }

    public function getOrderForPutRequest()
    {
        $opportunity = $this->route('opportunity');

        if (!$this->opportunity_stage_id) {
            return $opportunity->order;
        }

        if ($opportunity->opportunity_stage_id == $this->opportunity_stage_id) {
            return $opportunity->order;
        }

        return Opportunity::where("opportunity_stage_id", $this->opportunity_stage_id)->latest('id')->value('order') + 1;
    }
}

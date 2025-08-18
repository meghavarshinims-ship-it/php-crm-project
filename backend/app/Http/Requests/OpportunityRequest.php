<?php

namespace App\Http\Requests;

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
            "contact_name" => [
                "required"
            ],
            "email" => [
                "required",
                "email:rfc,dns",
                Rule::unique("tenant.opportunities", "email")->whereNull("deleted_at"),
            ],
            "phone_no" => [
                "nullable",
                'regex:/^\(\d{3}\) \d{3}-\d{4}$/',
                Rule::unique("tenant.opportunities", "phone_no")->whereNull("deleted_at"),
            ],
            "opportunity_name" => [
                "required"
            ],
            "opportunity_stage_id" => ["nullable", Rule::exists("tenant.opportunity_stages", "id")->whereNull("deleted_at")],
            "opportunity_status_id" => ["nullable", Rule::exists("tenant.opportunity_statuses", "id")->whereNull("deleted_at")],
            "owner_id" => ["nullable", Rule::exists("tenant.employees", "id")->whereNull("deleted_at")],
            "follower_id" => ["nullable", Rule::exists("tenant.employees", "id")->whereNull("deleted_at")],
            "business_name" => ["nullable"],
            "opportunity_value" => ["nullable", "min:0"],
            "opportunity_source" => ["nullable"],
            "date" => [
                "required",
                "date",
                "after_or_equal:today"
            ],
            "time" => [
                "required",
                "date_format:H:i"
            ],
            "meeting_location" => [
                "nullable",
            ],
            "appointment_title" => [
                "nullable",
            ],
            "employee_id" => ["nullable", Rule::exists("tenant.employees", "id")->whereNull("deleted_at")],

            'tags' => ["nullable", "array"],
            'tags.*' => ["nullable", Rule::exists("tenant.tags", "id")->whereNull("deleted_at")],
        ];

        if ($this->isMethod('PUT')) {
            $rules['email'] = [
                'nullable',
                'email:rfc,dns',
                Rule::unique('tenant.opportunities')
                    ->ignore($this->route('opportunity')->id),
            ];

            $rules['phone_no'] = [
                "nullable",
                'regex:/^\(\d{3}\) \d{3}-\d{4}$/',
                Rule::unique("tenant.opportunities", "phone_no")
                    ->whereNull("deleted_at")
                    ->ignore($this->route('opportunity')->id),
            ];
        }

        return $rules;
    }

    public function getOpportunityPayload()
    {
        if ($this->isMethod('PUT')) {
            $order = $this-> getOrderForPutRequest();
        } else {
            $order = $this->getOrderForPostRequest();
        }

         return collect($this->validated())
            ->except([
                "tags"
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

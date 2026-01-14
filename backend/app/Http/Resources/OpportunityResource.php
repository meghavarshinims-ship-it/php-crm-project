<?php

namespace App\Http\Resources;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class OpportunityResource extends JsonResource
{
    protected $view;
    
    public function __construct($resource, $view = '')
    {
        parent::__construct($resource);
        $this->view = $view;
    }
    
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
        $timezone = getUserOrCompanyTimezone();

        if ($this->view == 'list') {
            // List view with translation
            return [
                "id" => $this->id,
                "email" => $this->email,
                "phone_no" => $this->phone_no,
                "opportunity_name" => DynamicTranslator::auto_translate($this->opportunity_name, $lang),
                "opportunity_stage_id" => $this->opportunity_stage_id,
                "opportunity_status_id" => $this->opportunity_status_id,
                "opportunity_value" => $this->opportunity_value,
                "owner_id" => $this->owner_id,
                "business_name" => $this->business_name != null ? DynamicTranslator::auto_translate($this->business_name, $lang) : null,
                "opportunity_source" => $this->opportunity_source,
                "order" => $this->order,
                "won_at" => $this->won_at,
                "lost_at" => $this->lost_at,
                "last_status_changed_at" => $this->last_status_changed_at,
                "last_stage_changed_at" => $this->last_stage_changed_at,
                "is_opportunity_converted" => $this->is_opportunity_converted,
                "date" => $this->date,
                "time" => $this->time,
                "meeting_location" => $this->meeting_location != null ? DynamicTranslator::auto_translate($this->meeting_location, $lang) : null,
                "appointment_title" => $this->appointment_title != null ? DynamicTranslator::auto_translate($this->appointment_title, $lang) : null,
                "country_code" => $this->country_code,

                "pipline_id" => $this->pipline_id,
                "contact_id" => $this->contact_id,
                "additional_contact_ids" => $this->additional_contact_ids, // ADDED THIS LINE
                "source" => $this->source,
                "industry_type_id" => $this->industry_type_id,
                "industry_id" => $this->industry_id,
                "interested_id" => $this->interested_id,
                "follow_up_id" => $this->follow_up_id,
                "priority" => $this->priority,
                'attachments' => $this->attachments,
                "source_detail" => $this->source_details
                    ? [
                        "id" => $this->source_details?->id,
                        "name" => $this->source_details?->name,
                        "status" => $this->source_details?->status,
                    ]
                    : null,
                'tags' => TagResource::collection(
                    $this->tags
                ),
                'followers' => EmployeeResource::collection(
                    $this->followers
                ),
                "opportunityStage" => new OpportunityStageResource(
                    $this->opportunityStage
                ),
                "opportunityStatus" => new OpportunityStatusResource(
                    $this->opportunityStatus
                ),
                "owner" => new EmployeeResource(
                    $this->owner
                ),
                "employee" => new EmployeeResource(
                    $this->employee
                ),

                // New relationships
                "pipline" => new PiplineResource(
                    $this->pipline
                ),
                "industryType" => new IndustryTypeResource(
                    $this->industryType
                ),
                "industry" => new IndustryResource(
                    $this->industry
                ),
                "interested" => new InterestedResource(
                    $this->interested
                ),
                "followUp" => new FollowUpResource(
                    $this->followUp
                ),
                "contact" => new ContactResource(
                    $this->contact
                ),

                "days_since_last_stage_change" => $this->last_stage_changed_at
                    ? Carbon::parse($this->last_stage_changed_at)
                        ->timezone($timezone)
                        ->startOfDay()
                        ->diffInDays(now($timezone)->startOfDay())
                    : null,

                "days_since_last_status_change" => $this->last_status_changed_at
                    ? Carbon::parse($this->last_status_changed_at)
                        ->timezone($timezone)
                        ->startOfDay()
                        ->diffInDays(now($timezone)->startOfDay())
                    : null,

                "days_since_last_update" => $this->updated_at
                    ? Carbon::parse($this->updated_at)
                        ->timezone($timezone)
                        ->startOfDay()
                        ->diffInDays(now($timezone)->startOfDay())
                    : null,

                // Formatted Dates (use helper for timezone-safe display)
                "last_status_changed_at_formatted_date" => $this->last_status_changed_at
                    ? refactorDateTimezone($this->last_status_changed_at, "M d, Y")
                    : null,

                // Formatted Dates (use helper for timezone-safe display)
                "lost_at_formatted_date" => $this->lost_at
                    ? refactorDateTimezone($this->lost_at, "M d, Y")
                    : null,

                "won_at_formatted_date" => $this->won_at
                    ? refactorDateTimezone($this->won_at, "M d, Y")
                    : null,

                "last_stage_changed_at_formatted_date" => $this->last_stage_changed_at
                    ? refactorDateTimezone($this->last_stage_changed_at, "M d, Y")
                    : null,

                "created_at_formatted_date" => $this->created_at
                    ? refactorDateTimezone($this->created_at, "M d, Y h:i a")
                    : null,

                "updated_at_formatted_date" => $this->updated_at
                    ? refactorDateTimezone($this->updated_at, "M d, Y h:i a")
                    : null,

                "created_by" => $this->getCreatedBy($lang),
                "custom_fields" => $this->custom_fields ?? [],
            ];
        } else {
            // Detailed view with translation
            return [
                "id" => $this->id,
                "email" => $this->email,
                "phone_no" => $this->phone_no,
                "opportunity_name" => DynamicTranslator::auto_translate($this->opportunity_name, $lang),
                "opportunity_stage_id" => $this->opportunity_stage_id,
                "opportunity_status_id" => $this->opportunity_status_id,
                "opportunity_value" => $this->opportunity_value,
                "owner_id" => $this->owner_id,
                "business_name" => $this->business_name != null ? DynamicTranslator::auto_translate($this->business_name, $lang) : null,
                "opportunity_source" => $this->opportunity_source,
                "order" => $this->order,
                "won_at" => $this->won_at,
                "lost_at" => $this->lost_at,
                "last_status_changed_at" => $this->last_status_changed_at,
                "last_stage_changed_at" => $this->last_stage_changed_at,
                "is_opportunity_converted" => $this->is_opportunity_converted,
                "date" => $this->date,
                "time" => $this->time,
                "meeting_location" => $this->meeting_location != null ? DynamicTranslator::auto_translate($this->meeting_location, $lang) : null,
                "appointment_title" => $this->appointment_title != null ? DynamicTranslator::auto_translate($this->appointment_title, $lang) : null,
                "country_code" => $this->country_code,

                // New fields
                "pipline_id" => $this->pipline_id,
                "contact_id" => $this->contact_id,
                "additional_contact_ids" => $this->additional_contact_ids, // ADDED THIS LINE
                "source" => $this->source,
                "industry_type_id" => $this->industry_type_id,
                "industry_id" => $this->industry_id,
                "interested_id" => $this->interested_id,
                "follow_up_id" => $this->follow_up_id,
                "priority" => $this->priority,
                'attachments' => $this->attachments,
                "source_detail" => $this->source_details
                    ? [
                        "id" => $this->source_details?->id,
                        "name" => $this->source_details?->name,
                        "status" => $this->source_details?->status,
                    ]
                    : null,
                'tags' => TagResource::collection(
                    $this->tags
                ),
                'followers' => EmployeeResource::collection(
                    $this->followers
                ),
                "opportunityStage" => new OpportunityStageResource(
                    $this->opportunityStage
                ),
                "opportunityStatus" => new OpportunityStatusResource(
                    $this->opportunityStatus
                ),
                "owner" => new EmployeeResource(
                    $this->owner
                ),
                "employee" => new EmployeeResource(
                    $this->employee
                ),

                // New relationships
                "pipline" => new PiplineResource(
                    $this->pipline
                ),
                "industryType" => new IndustryTypeResource(
                    $this->industryType
                ),
                "industry" => new IndustryResource(
                    $this->industry
                ),
                "interested" => new InterestedResource(
                    $this->interested
                ),
                "followUp" => new FollowUpResource(
                    $this->followUp
                ),
                "contact" => new ContactResource(
                    $this->contact
                ),

                // If you want to include additional contacts as full objects, add this:
                'additional_contacts' => ContactResource::collection(
                    $this->additionalContacts ?? []
                ),

                "days_since_last_stage_change" => $this->last_stage_changed_at
                    ? Carbon::parse($this->last_stage_changed_at)
                        ->timezone($timezone)
                        ->startOfDay()
                        ->diffInDays(now($timezone)->startOfDay())
                    : null,

                "days_since_last_status_change" => $this->last_status_changed_at
                    ? Carbon::parse($this->last_status_changed_at)
                        ->timezone($timezone)
                        ->startOfDay()
                        ->diffInDays(now($timezone)->startOfDay())
                    : null,

                "days_since_last_update" => $this->updated_at
                    ? Carbon::parse($this->updated_at)
                        ->timezone($timezone)
                        ->startOfDay()
                        ->diffInDays(now($timezone)->startOfDay())
                    : null,

                // Formatted Dates (use helper for timezone-safe display)
                "last_status_changed_at_formatted_date" => $this->last_status_changed_at
                    ? refactorDateTimezone($this->last_status_changed_at, "m/d/Y")
                    : null,

                // Formatted Dates (use helper for timezone-safe display)
                "lost_at_formatted_date" => $this->lost_at
                    ? refactorDateTimezone($this->lost_at, "m/d/Y")
                    : null,

                "won_at_formatted_date" => $this->won_at
                    ? refactorDateTimezone($this->won_at, "M d, Y")
                    : null,

                "last_stage_changed_at_formatted_date" => $this->last_stage_changed_at
                    ? refactorDateTimezone($this->last_stage_changed_at, "M d, Y")
                    : null,

                "created_at_formatted_date" => $this->created_at
                    ? refactorDateTimezone($this->created_at, "M d, Y h:i a")
                    : null,

                "updated_at_formatted_date" => $this->updated_at
                    ? refactorDateTimezone($this->updated_at, "M d, Y h:i a")
                    : null,

                "created_by" => $this->getCreatedBy($lang),
                "custom_fields" => $this->custom_fields ?? [],
            ];
        }
    }

    public function getCreatedBy($lang)
    {
        $name = null;

        $employee = $this->opportunityCreated;

        if ($employee) {
            if ($employee->first_name) {
                $name = DynamicTranslator::auto_translate($employee->first_name, $lang);
            }

            if ($employee->last_name) {
                $name = $name . ' ' . DynamicTranslator::auto_translate($employee->last_name, $lang);
            }
        }

        return $name;
    }
}

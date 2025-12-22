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
                "additional_contact_ids" => $this->relationLoaded('additionalContacts')
                    ? $this->additionalContacts->pluck('id')->values()
                    : [],

                "additional_contacts" => $this->relationLoaded('additionalContacts')
                    ? $this->additionalContacts->map(function ($contact) {
                        return [
                            'id' => $contact->id,
                            'first_name' => $contact->first_name,
                            'last_name' => $contact->last_name,
                            'email' => $contact->email,
                            'phone_no' => $contact->phone_no,
                        ];
                    })
                    : [],
 
                // New fields
                "pipline_id" => $this->pipline_id,
                "contact_id" => $this->contact_id,
                "source" => $this->source,
                "industry_type_id" => $this->industry_type_id,
                "industry_id" => $this->industry_id,
                "interested_id" => $this->interested_id,
                "follow_up_id" => $this->follow_up_id,
                "priority" => $this->priority,
                'attachments' => $this->attachments,
               
                // Related data with translation
                "source_detail_name" => $this->relationLoaded('source_details') && $this->source_details
                    ? DynamicTranslator::auto_translate($this->source_details->name, $lang)
                    : null,
                   
                "opportunity_stage_name" => $this->relationLoaded('opportunityStage') && $this->opportunityStage
                    ? DynamicTranslator::auto_translate($this->opportunityStage->name, $lang)
                    : null,
                   
                "opportunity_status_name" => $this->relationLoaded('opportunityStatus') && $this->opportunityStatus
                    ? DynamicTranslator::auto_translate($this->opportunityStatus->status, $lang)
                    : null,
                   
                "owner_name" => $this->relationLoaded('owner') && $this->owner
                    ? trim(
                        DynamicTranslator::auto_translate($this->owner->first_name, $lang) . ' ' .
                        ($this->owner->last_name ? DynamicTranslator::auto_translate($this->owner->last_name, $lang) : '')
                      )
                    : null,
 
                // Formatted dates
                "last_status_changed_at_formatted_date" => $this->last_status_changed_at
                    ? refactorDateTimezone($this->last_status_changed_at, "m/d/Y")
                    : null,
                "expected_closing_date" => $this->expected_closing_date ? refactorDateTimezone($this->expected_closing_date, "m/d/Y") : null,
                "estimated_move_in" => $this->estimated_move_in ? refactorDateTimezone($this->estimated_move_in, "m/d/Y") : null,
 
                "lost_at_formatted_date" => $this->lost_at
                    ? refactorDateTimezone($this->lost_at, "m/d/Y")
                    : null,
 
                "won_at_formatted_date" => $this->won_at
                    ? refactorDateTimezone($this->won_at, "m/d/Y")
                    : null,
 
                "last_stage_changed_at_formatted_date" => $this->last_stage_changed_at
                    ? refactorDateTimezone($this->last_stage_changed_at, "m/d/Y")
                    : null,
 
                "created_at_formatted_date" => $this->created_at
                    ? refactorDateTimezone($this->created_at, "m/d/Y")
                    : null,
 
                "updated_at_formatted_date" => $this->updated_at
                    ? refactorDateTimezone($this->updated_at, "m/d/Y")
                    : null,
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
                "additional_contact_ids" => $this->relationLoaded('additionalContacts')
                        ? $this->additionalContacts->pluck('id')->values()
                         : [],

                "additional_contacts" => $this->relationLoaded('additionalContacts')
                                            ? $this->additionalContacts->map(function ($contact) {
                                                return [
                                                    'id' => $contact->id,
                                                    'first_name' => $contact->first_name,
                                                    'last_name' => $contact->last_name,
                                                    'email' => $contact->email,
                                                    'phone_no' => $contact->phone_no,
                                                ];
                                            })
                                            : [],
 
                // New fields
                "pipline_id" => $this->pipline_id,
                "contact_id" => $this->contact_id,
                "source" => $this->source,
                "industry_type_id" => $this->industry_type_id,
                "industry_id" => $this->industry_id,
                "interested_id" => $this->interested_id,
                "follow_up_id" => $this->follow_up_id,
                "priority" => $this->priority,
                'attachments' => $this->attachments,
               
                // Formatted dates
                "last_status_changed_at_formatted_date" => $this->last_status_changed_at
                    ? refactorDateTimezone($this->last_status_changed_at, "m/d/Y")
                    : null,
 
                "lost_at_formatted_date" => $this->lost_at
                    ? refactorDateTimezone($this->lost_at, "m/d/Y")
                    : null,
 
                "won_at_formatted_date" => $this->won_at
                    ? refactorDateTimezone($this->won_at, "m/d/Y")
                    : null,
                "expected_closing_date" => $this->expected_closing_date ? refactorDateTimezone($this->expected_closing_date, "m/d/Y") : null,
                "estimated_move_in" => $this->estimated_move_in ? refactorDateTimezone($this->estimated_move_in, "m/d/Y") : null,
 
                "last_stage_changed_at_formatted_date" => $this->last_stage_changed_at
                    ? refactorDateTimezone($this->last_stage_changed_at, "m/d/Y")
                    : null,
 
                "created_at_formatted_date" => $this->created_at
                    ? refactorDateTimezone($this->created_at, "m/d/Y")
                    : null,
 
                "updated_at_formatted_date" => $this->updated_at
                    ? refactorDateTimezone($this->updated_at, "m/d/Y")
                    : null,
 
                // Related resources with conditional loading and translation
                "source_details" => $this->whenLoaded('source_details', function () use ($lang) {
                    return $this->source_details ? [
                        "id" => $this->source_details->id,
                        "name" => DynamicTranslator::auto_translate($this->source_details->name, $lang),
                        "status" => $this->source_details->status,
                    ] : null;
                }),
               
                'tags' => TagResource::collection($this->whenLoaded('tags')),
               
                'followers' => EmployeeResource::collection($this->whenLoaded('followers')),
               
                "opportunityStage" => $this->whenLoaded('opportunityStage', function () use ($lang) {
                    return $this->opportunityStage ? [
                        'id' => $this->opportunityStage->id,
                        'name' => DynamicTranslator::auto_translate($this->opportunityStage->name, $lang),
                        'order' => $this->opportunityStage->order,
                        'pipline_id' => $this->opportunityStage->pipline_id,
                    ] : null;
                }),
               
                "opportunityStatus" => $this->whenLoaded('opportunityStatus', function () use ($lang) {
                    return $this->opportunityStatus ? [
                        'id' => $this->opportunityStatus->id,
                        'status' => DynamicTranslator::auto_translate($this->opportunityStatus->status, $lang),
                    ] : null;
                }),
               
                "owner" => $this->whenLoaded('owner', function () use ($lang) {
                    return $this->owner ? new EmployeeResource($this->owner) : null;
                }),
               
                "employee" => $this->whenLoaded('employee', function () use ($lang) {
                    return $this->employee ? new EmployeeResource($this->employee) : null;
                }),
 
                // New relationships
                "pipline" => $this->whenLoaded('pipline', function () use ($lang) {
                    return $this->pipline ? [
                        'id' => $this->pipline->id,
                        'name' => DynamicTranslator::auto_translate($this->pipline->name, $lang),
                    ] : null;
                }),
               
                "industryType" => $this->whenLoaded('industryType', function () use ($lang) {
                    return $this->industryType ? [
                        'id' => $this->industryType->id,
                        'name' => DynamicTranslator::auto_translate($this->industryType->name, $lang),
                    ] : null;
                }),
               
                "industry" => $this->whenLoaded('industry', function () use ($lang) {
                    return $this->industry ? [
                        'id' => $this->industry->id,
                        'name' => DynamicTranslator::auto_translate($this->industry->name, $lang),
                    ] : null;
                }),
               
                "interested" => $this->whenLoaded('interested', function () use ($lang) {
                    return $this->interested ? [
                        'id' => $this->interested->id,
                        'name' => DynamicTranslator::auto_translate($this->interested->name, $lang),
                    ] : null;
                }),
               
                "followUp" => $this->whenLoaded('followUp', function () use ($lang) {
                    return $this->followUp ? [
                        'id' => $this->followUp->id,
                        'name' => DynamicTranslator::auto_translate($this->followUp->name, $lang),
                    ] : null;
                }),
               
                "contact" => $this->whenLoaded('contact', function () use ($lang) {
                    return $this->contact ? new ContactResource($this->contact) : null;
                }),
 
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
 
                "created_by" => $this->getCreatedBy($lang)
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
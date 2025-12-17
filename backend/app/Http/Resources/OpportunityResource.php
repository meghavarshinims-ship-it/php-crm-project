<?php

namespace App\Http\Resources;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class OpportunityResource extends JsonResource
{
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

        return [
            "id" => $this->id,
            "email" => $this->email,
            "phone_no" => $this->phone_no,
            "opportunity_name" => $translate ? DynamicTranslator::auto_translate($this->opportunity_name, $lang) : $this->opportunity_name,
            "opportunity_stage_id" => $this->opportunity_stage_id,
            "opportunity_status_id" => $this->opportunity_status_id,
            "opportunity_value" => $this->opportunity_value,
            "owner_id" => $this->owner_id,
            "business_name" => $translate && $this->business_name != null ? DynamicTranslator::auto_translate($this->business_name, $lang) : $this->business_name,
            "opportunity_source" => $this->opportunity_source,
            "order" => $this->order,
            "won_at" => $this->won_at,
            "lost_at" => $this->lost_at,
            "last_status_changed_at" => $this->last_status_changed_at,
            "last_stage_changed_at" => $this->last_stage_changed_at,
            "is_opportunity_converted" => $this->is_opportunity_converted,
            "date" => $this->date,
            "time" => $this->time,
            "meeting_location" => $translate && $this->meeting_location != null ? DynamicTranslator::auto_translate($this->meeting_location, $lang) : $this->meeting_location,
            "appointment_title" => $translate && $this->appointment_title != null ? DynamicTranslator::auto_translate($this->appointment_title, $lang) : $this->appointment_title,
            "country_code" => $this->country_code,

            // New fields
            "pipline_id" => $this->pipline_id,
            "contact_id" => $this->contact_id,
            "source" => $translate && $this->source != null ? DynamicTranslator::auto_translate($this->source, $lang) : $this->source,
            "industry_type_id" => $this->industry_type_id,
            "industry_id" => $this->industry_id,
            "interested_id" => $this->interested_id,
            "follow_up_id" => $this->follow_up_id,
            "priority" => $translate && $this->priority != null ? DynamicTranslator::auto_translate($this->priority, $lang) : $this->priority,
            'attachments' => $this->attachments,
            
            // Related data with translation
            "source_detail_name" => $this->relationLoaded('source_details') && $this->source_details 
                ? ($translate ? DynamicTranslator::auto_translate($this->source_details->name, $lang) : $this->source_details->name)
                : null,
                
            "opportunity_stage_name" => $this->relationLoaded('opportunityStage') && $this->opportunityStage 
                ? ($translate ? DynamicTranslator::auto_translate($this->opportunityStage->name, $lang) : $this->opportunityStage->name)
                : null,
                
            "opportunity_status_name" => $this->relationLoaded('opportunityStatus') && $this->opportunityStatus 
                ? ($translate ? DynamicTranslator::auto_translate($this->opportunityStatus->status, $lang) : $this->opportunityStatus->status)
                : null,
                
            "owner_name" => $this->relationLoaded('owner') && $this->owner 
                ? ($translate ? 
                    trim(
                        DynamicTranslator::auto_translate($this->owner->first_name, $lang) . ' ' . 
                        ($this->owner->last_name ? DynamicTranslator::auto_translate($this->owner->last_name, $lang) : '')
                    ) 
                    : trim($this->owner->first_name . ' ' . $this->owner->last_name)
                  ) 
                : null,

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
            "source_details" => $this->whenLoaded('source_details', function () use ($lang, $translate) {
                return $this->source_details ? [
                    "id" => $this->source_details->id,
                    "name" => $translate ? DynamicTranslator::auto_translate($this->source_details->name, $lang) : $this->source_details->name,
                    "status" => $this->source_details->status,
                ] : null;
            }),
            
            'tags' => TagResource::collection($this->whenLoaded('tags')),
            
            'followers' => EmployeeResource::collection($this->whenLoaded('followers')),
            
            "opportunityStage" => $this->whenLoaded('opportunityStage', function () use ($lang, $translate) {
                return $this->opportunityStage ? [
                    'id' => $this->opportunityStage->id,
                    'name' => $translate ? DynamicTranslator::auto_translate($this->opportunityStage->name, $lang) : $this->opportunityStage->name,
                    'order' => $this->opportunityStage->order,
                    'pipline_id' => $this->opportunityStage->pipline_id,
                ] : null;
            }),
            
            "opportunityStatus" => $this->whenLoaded('opportunityStatus', function () use ($lang, $translate) {
                return $this->opportunityStatus ? [
                    'id' => $this->opportunityStatus->id,
                    'status' => $translate ? DynamicTranslator::auto_translate($this->opportunityStatus->status, $lang) : $this->opportunityStatus->status,
                ] : null;
            }),
            
            "owner" => $this->whenLoaded('owner', function () use ($lang, $translate) {
                return $this->owner ? new EmployeeResource($this->owner) : null;
            }),
            
            "employee" => $this->whenLoaded('employee', function () use ($lang, $translate) {
                return $this->employee ? new EmployeeResource($this->employee) : null;
            }),

            // New relationships
            "pipline" => $this->whenLoaded('pipline', function () use ($lang, $translate) {
                return $this->pipline ? [
                    'id' => $this->pipline->id,
                    'name' => $translate ? DynamicTranslator::auto_translate($this->pipline->name, $lang) : $this->pipline->name,
                ] : null;
            }),
            
            "industryType" => $this->whenLoaded('industryType', function () use ($lang, $translate) {
                return $this->industryType ? [
                    'id' => $this->industryType->id,
                    'name' => $translate ? DynamicTranslator::auto_translate($this->industryType->name, $lang) : $this->industryType->name,
                ] : null;
            }),
            
            "industry" => $this->whenLoaded('industry', function () use ($lang, $translate) {
                return $this->industry ? [
                    'id' => $this->industry->id,
                    'name' => $translate ? DynamicTranslator::auto_translate($this->industry->name, $lang) : $this->industry->name,
                ] : null;
            }),
            
            "interested" => $this->whenLoaded('interested', function () use ($lang, $translate) {
                return $this->interested ? [
                    'id' => $this->interested->id,
                    'name' => $translate ? DynamicTranslator::auto_translate($this->interested->name, $lang) : $this->interested->name,
                ] : null;
            }),
            
            "followUp" => $this->whenLoaded('followUp', function () use ($lang, $translate) {
                return $this->followUp ? [
                    'id' => $this->followUp->id,
                    'name' => $translate ? DynamicTranslator::auto_translate($this->followUp->name, $lang) : $this->followUp->name,
                ] : null;
            }),
            
            "contact" => $this->whenLoaded('contact', function () use ($lang, $translate) {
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

            "created_by" => $this->getCreatedBy($lang, $translate)
        ];
    }

    public function getCreatedBy($lang, $translate)
    {
        $name = null;

        $employee = $this->opportunityCreated;

        if ($employee) {
            if ($employee->first_name) {
                $name = $translate ? DynamicTranslator::auto_translate($employee->first_name, $lang) : $employee->first_name;
            }

            if ($employee->last_name) {
                $name = ($name ? $name . ' ' : '') . ($translate ? DynamicTranslator::auto_translate($employee->last_name, $lang) : $employee->last_name);
            }
        }

        return $name;
    }
}
<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class EmailSequenceResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');

        return [
            'id' => $this->id,
            'name' => DynamicTranslator::auto_translate($this->name, $lang),
            'trigger_event' => $this->trigger_event,
            'trigger_model' => $this->trigger_model,
            'status' => $this->status,
            'total_enrolled' => $this->total_enrolled,
            'active_enrolled' => $this->active_enrolled,
            'emails_delivered' => $this->emails_delivered,
            'emails_opened' => $this->emails_opened,
            'emails_clicked' => $this->emails_clicked,
            'emails_replied' => $this->emails_replied,
            'emails_bounced' => $this->emails_bounced,
            'allow_reentry' => $this->allow_reentry,
            'allow_multiple_opportunities' => $this->allow_multiple_opportunities,
            'stop_on_response' => $this->stop_on_response,
            'timezone_id' => $this->timezone_id,
            'specific_time' => $this->specific_time,
            'start_time' => $this->start_time,
            'end_time' => $this->end_time,
            'include_sunday' => $this->include_sunday,
            'include_monday' => $this->include_monday,
            'include_tuesday' => $this->include_tuesday,
            'include_wednesday' => $this->include_wednesday,
            'include_thursday' => $this->include_thursday,
            'include_friday' => $this->include_friday,
            'include_saturday' => $this->include_saturday,
            'from_name' => $this->from_name,
            'from_email' => $this->from_email,
            'from_number' => $this->from_number,
            'mark_as_read' => $this->mark_as_read,
            'record_status' => $this->record_status,
            'publish_at' => $this->publish_at,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'created_by' => $this->created_by,
            
            // Relationships
            'timezone' => $this->whenLoaded('timezone'),
            'employee' => $this->whenLoaded('employee', function () {
                return new EmployeeResource($this->employee);
            }),
        ];
    }
}

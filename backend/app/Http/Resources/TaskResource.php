<?php
 
namespace App\Http\Resources;
 
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;
class TaskResource extends JsonResource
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
        if(!empty($request->all())){
             return [
                "id" => $this->id,
                "title" => !empty($this->title)?DynamicTranslator::auto_translate($this->title,$lang):'',
                "description" => !empty($this->description)?DynamicTranslator::auto_translate($this->description,$lang):'',
                "status" => !empty($this->status)?DynamicTranslator::auto_translate($this->status,$lang):'',
                "start_date" => $this->start_date,
                "opportunity_id" => $this->opportunity_id,
                "contact_id" => $this->contact_id,
                'status'     => $this->status,
                'priority'   => $this->priority,
                "formatted_start_date" => $this->start_date
                    ? refactorDateTimezone($this->start_date, "d/m/Y")
                    : null,
                "due_date" => $this->due_date,
                'start_time' => $this->start_time, 
                'end_time' => $this->end_time,     // HH:MM                
                "formatted_start_datetime" => ($this->start_date && $this->start_time)
                    ? refactorDateTimezone($this->start_date->format('Y-m-d') . ' ' . $this->start_time, "Y-m-d h:i")
                    : null,
                "formatted_end_datetime" => ($this->due_date && $this->end_time)
                    ? refactorDateTimezone($this->due_date->format('Y-m-d') . ' ' . $this->end_time, "Y-m-d h:i")
                    : null,
 
                // appointment datetimes
                'appointment_start_time' => $this->appointment_start_time ? $this->appointment_start_time : null,
                'appointment_end_time' => $this->appointment_end_time ? $this->appointment_end_time : null,
 
                // appointment id
                'appointment_id' => $this->appointment_id ?? null,
                "created_at" => $this->created_at,
                "formatted_due_date" => $this->due_date
                    ? refactorDateTimezone($this->due_date, "d/m/Y")
                    : null,
                'attachments' => $this->attachments,
 
               'contact' => $this->contact ? [
                    'id'         => $this->contact->id,
                    'first_name' => $this->contact->first_name,
                    'profile'    => $this->contact->profile ?? null,
                ] : null,

                'agent' => $this->agent ? [
                    'id'         => $this->agent->id,
                    'first_name' => $this->agent->first_name,
                    'profile'    => $this->agent->profile ?? null,
                ] : null,
 
                // "opportunity" => new OpportunityResource(
                //     $this->opportunity
                // )
            ];
        }else{
             return [
                "id" => $this->id,
                "title" => $this->title,
                "description" => $this->description,
                "status" => $this->status,
                "start_date" => $this->start_date,
                "opportunity_id" => $this->opportunity_id,
                "contact_id" => $this->contact_id,
                'status'     => $this->status,
                'priority'   => $this->priority,
                "formatted_start_date" => $this->start_date
                    ? refactorDateTimezone($this->start_date, "d/m/Y")
                    : null,
                "due_date" => $this->due_date,
                'start_time' => $this->start_time, // HH:MM
                'end_time' => $this->end_time,     // HH:MM
               
                "formatted_start_datetime" => ($this->start_date && $this->start_time)
                    ? refactorDateTimezone($this->start_date->format('Y-m-d') . ' ' . $this->start_time, "Y-m-d h:i")
                    : null,
                "formatted_end_datetime" => ($this->due_date && $this->end_time)
                    ? refactorDateTimezone($this->due_date->format('Y-m-d') . ' ' . $this->end_time, "Y-m-d h:i")
                    : null,
 
                // appointment datetimes
                'appointment_start_time' => $this->appointment_start_time ? $this->appointment_start_time : null,
                'appointment_end_time' => $this->appointment_end_time ? $this->appointment_end_time : null,
 
                // appointment id
                'appointment_id' => $this->appointment_id ?? null,
                "created_at" => $this->created_at,
                "formatted_due_date" => $this->due_date
                    ? refactorDateTimezone($this->due_date, "d/m/Y")
                    : null,
                'attachments' => $this->attachments,
 
                'contact' => $this->contact ? [
                    'id'         => $this->contact->id,
                    'first_name' => $this->contact->first_name,
                    'profile'    => $this->contact->profile ?? null,
                ] : null,

                'agent' => $this->agent ? [
                    'id'         => $this->agent->id,
                    'first_name' => $this->agent->first_name,
                    'profile'    => $this->agent->profile ?? null,
                ] : null,
            
 
                // "opportunity" => new OpportunityResource(
                //     $this->opportunity
                // )
            ];
        }
       
    }
}
 
 
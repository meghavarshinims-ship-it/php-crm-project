<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;
class NoteResource extends JsonResource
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
        if(!empty($request->all()) && is_array($request->all())) {
            return [
                "id" => $this->id,
                "contact_id" => $this->contact_id,
                "opportunity_id" => $this->opportunity_id,
                "note" => !empty($this->note)?DynamicTranslator::auto_translate($this->note, $lang):'',
                "date" => $this->updated_at || $this->created_at
                    ? refactorDateTimezone($this->updated_at ?? $this->created_at, 'M d, Y h:i A')
                    : null,
                'attachments' => $this->attachments,
                "agent" => new EmployeeResource(
                    $this->agent
                ),
                
                "contact" => new ContactResource(
                    $this->contact
                ),

                // "opportunity" => new OpportunityResource(
                //     $this->opportunity
                // )
            ];
        }else{
            return [
            "id" => $this->id,
            "contact_id" => $this->contact_id,
            "opportunity_id" => $this->opportunity_id,
            "note" => $this->note,
            "date" => $this->updated_at || $this->created_at
                ? refactorDateTimezone($this->updated_at ?? $this->created_at, 'M d, Y h:i A')
                : null,
            'attachments' => $this->attachments,
            "agent" => new EmployeeResource(
                $this->agent
            ),
            
            "contact" => new ContactResource(
                $this->contact
            ),

            // "opportunity" => new OpportunityResource(
            //     $this->opportunity
            // )
        ];
        }
    }
}

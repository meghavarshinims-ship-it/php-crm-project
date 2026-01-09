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
        $translate = (bool) $request->get('translation', false);

        return [
            'id' => $this->id,
            'contact_id' => $this->contact_id,
            'opportunity_id' => $this->opportunity_id,

            'note' => $translate
                ? DynamicTranslator::auto_translate($this->note, $lang)
                : $this->note,

            'date' => ($this->updated_at ?? $this->created_at)
                ? refactorDateTimezone(
                    $this->updated_at ?? $this->created_at,
                    'M d, Y h:i A'
                )
                : null,

            // ✅ Attachments via accessor (MediaLibrary)
            'attachments' => $this->attachments,

            // ✅ Minimal contact only (NO agent)
            'contact' => $this->contact ? [
                'id' => $this->contact->id,
                'first_name' => $this->contact->first_name,
                'last_name' => $this->contact->last_name,
                'profile' => $this->contact->profile_picture
                    ? url($this->contact->profile_picture)
                    : null,
            ] : null,

            'agent' => $this->agent ? [
                'id' => $this->agent->id,
                'first_name' => $this->agent->first_name,
                'last_name' => $this->agent->last_name,
            ] : null,
        ];
        
    }
}

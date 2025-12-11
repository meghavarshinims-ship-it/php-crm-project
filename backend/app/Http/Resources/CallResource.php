<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;
class CallResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = auth()->user()->preferred_language ?? 'en';
       
        return [
            'id' => $this->id,
            'contact_id' => $this->contact_id,
            'contact' => [
                'id' => $this->contact->id ?? null,
                'first_name' => DynamicTranslator::auto_translate($this->contact->first_name ?? '',$lang),
                'phone_no' => $this->contact->phone_no ?? null,
            ],
            'twilio_call_sid' => $this->twilio_call_sid,
            'from_number' => $this->from_number,
            'to_number' => $this->to_number,
            'direction' => $this->direction,
            'status' => $this->status,
            'duration' => $this->duration,
            'formatted_duration' => $this->getFormattedDuration(),
            'price' => $this->price,
            'formatted_price' => $this->getFormattedPrice(),
            'price_unit' => $this->price_unit,
            'recording_url' => $this->recording_url,
            'recording_sid' => $this->recording_sid,
            'recording_duration' => $this->recording_duration,
            "transcription_sid" => $this->transcription_sid,
            "transcription_url" => $this->transcription_url,
            "transcription_status" => $this->transcription_status,
            "transcription_text" => $this->transcription_text,
            'call_type' => $this->call_type,
            'answered_by' => $this->answered_by,
            'call_start_time' => $this->call_start_time?->toISOString(),
            'call_end_time' => $this->call_end_time?->toISOString(),
            'notes' => !empty($this->notes)?DynamicTranslator::auto_translate($this->notes ?? '',$lang):'',
            'tags' => $this->tags ?? [],
            'is_recorded' => $this->is_recorded,
            'recording_status' => $this->recording_status,
            'twilio_response' => $this->twilio_response,
            'created_at' => $this->created_at?->toISOString(),
            'formatted_created_at' => $this->created_at 
                ? refactorDateTimezone($this->created_at, 'M d, Y h:i A') 
                : null,
            
            // Computed fields
            'is_inbound' => $this->isInbound(),
            'is_outbound' => $this->isOutbound(),
            'is_answered' => $this->isAnswered(),
            'is_completed' => $this->isCompleted(),
            'has_recording' => $this->isRecorded(),
            
            // Status labels
            'status_label' => $this->getStatusLabel(),
            'direction_label' => $this->getDirectionLabel(),
            'call_type_label' => $this->getCallTypeLabel(),
        ];
    }

    private function getStatusLabel(): string
    {
        return match($this->status) {
            'initiated' => 'Initiated',
            'ringing' => 'Ringing',
            'answered' => 'Answered',
            'completed' => 'Completed',
            'busy' => 'Busy',
            'failed' => 'Failed',
            'no-answer' => 'No Answer',
            'canceled' => 'Canceled',
            default => ucfirst($this->status ?? 'Unknown')
        };
    }

    private function getDirectionLabel(): string
    {
        return match($this->direction) {
            'inbound' => 'Incoming',
            'outbound' => 'Outgoing',
            'outbound-api' => 'Outgoing API',
            default => ucfirst($this->direction ?? 'Unknown')
        };
    }

    private function getCallTypeLabel(): string
    {
        return match($this->call_type) {
            'inbound' => 'Incoming',
            'outbound' => 'Outgoing',
            'outbound-api' => 'Outgoing API',
            default => ucfirst($this->call_type ?? 'Unknown')
        };
    }
}

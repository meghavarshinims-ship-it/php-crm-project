<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CallResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'from_number' => $this->from_number,
            'to_number' => $this->to_number,
            'sid' => $this->sid,
            'duration' => $this->duration,
            'status' => $this->status,
            'call_at' => $this->call_at,
            'recording_url' => $this->recording_url,
            'recording_sid' => $this->recording_sid,
            'recording_duration' => $this->recording_duration,
            'contact_id' => $this->contact_id,
            
            // Computed fields
            'formatted_duration' => $this->duration > 0 ? gmdate('H:i:s', $this->duration) : '00:00:00',
            'formatted_recording_duration' => $this->recording_duration > 0 ? gmdate('H:i:s', $this->recording_duration) : null,
            'has_recording' => !empty($this->recording_url),
            'call_date' => $this->call_at ? $this->call_at->format('Y-m-d') : null,
            'call_time' => $this->call_at ? $this->call_at->format('H:i:s') : null,
            'status_label' => $this->getStatusLabel(),
            'duration_minutes' => $this->duration > 0 ? round($this->duration / 60, 2) : 0,

            "contact" => new ContactResource(
                $this->contact
            ),
        ];
    }

    /**
     * Get human readable status label
     */
    private function getStatusLabel(): string
    {
        return match($this->status) {
            'queued' => 'Queued',
            'ringing' => 'Ringing',
            'in-progress' => 'In Progress',
            'completed' => 'Completed',
            'busy' => 'Busy',
            'failed' => 'Failed',
            'no-answer' => 'No Answer',
            'canceled' => 'Canceled',
            default => ucfirst($this->status ?? 'Unknown'),
        };
    }
}

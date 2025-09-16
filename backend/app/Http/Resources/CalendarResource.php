<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Auth;

class CalendarResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            "id" => $this->id,
            "name" => $this->name,
            "description" => $this->description,
            "team_member_id" => $this->team_member_id,
            "unique_id" => $this->unique_id,
            "custom_url" => $this->custom_url,
            "is_archive" => (bool) $this->is_archive,
            "timezone_id" => $this->timezone_id,
            "status" => $this->status,
            "meeting_duration" => $this->formatMeetingDuration($this->meeting_duration),
            "date_updated" => $this->updated_at ? $this->updated_at->format('F d, Y') : null,
            "weekly_availability" => $this->weekly_availability

        ];
    }

    private function formatMeetingDuration($duration)
    {
        // $duration is in HH:MM:SS (e.g. 01:30:00)
        [$hours, $minutes, $seconds] = explode(':', $duration);

        $parts = [];
        if ((int)$hours > 0) {
            $parts[] = (int)$hours . ' hour' . ((int)$hours > 1 ? 's' : '');
        }
        if ((int)$minutes > 0) {
            $parts[] = (int)$minutes . ' minute' . ((int)$minutes > 1 ? 's' : '');
        }
        if ((int)$seconds > 0) {
            $parts[] = (int)$seconds . ' second' . ((int)$seconds > 1 ? 's' : '');
        }

        return implode(' ', $parts) ?: '0 minutes';
    }
}

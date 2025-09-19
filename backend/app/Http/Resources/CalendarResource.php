<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Auth;
use Illuminate\Support\Facades\Storage;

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
            'id'               => $this->id,
            'name'             => $this->name,
            'unique_id'        => $this->unique_id,
            'description'      => $this->description,
            'team_member_id'   => $this->team_member_id,
            'custom_url'       => $this->custom_url,
            'status'           => $this->status,
            'is_archive'       => $this->is_archive,
            'timezone_id'      => $this->timezone_id,
            'meeting_duration' => !empty($this->meeting_duration) ? $this->formatMeetingDuration($this->meeting_duration) : '',
            'slot_interval'    => isset($this->slot_interval) ? $this->formatMeetingDuration($this->slot_interval) : '',
            'weekly_availability' => $this->weekly_availability,
            'widget_shape'     => $this->widget_shape,
            'meeting_colour'   => $this->meeting_colour,
            'type'             => $this->type,
            'logo'             => $this->logo 
                                    ? Storage::disk('public')->url($this->logo) 
                                    : null,
            'created_at'       => $this->created_at,
            "date_updated" => $this->updated_at ? $this->updated_at->format('F d, Y') : null,
            'team_member'      => new EmployeeResource($this->whenLoaded('teamMember')),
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

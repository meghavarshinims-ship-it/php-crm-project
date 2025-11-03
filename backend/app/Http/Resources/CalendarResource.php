<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Auth;
use Illuminate\Support\Facades\Storage;
use App\Models\Timezone;
use App\Http\Controllers\Api\BusinessProfileController;


class CalendarResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        // Default timezone
        $timezone = null;

        // Step 1: Use calendar timezone if exists
        if (!empty($this->timezone_id)) {
            $timezone = Timezone::find($this->timezone_id);
        } else {
            // Step 2: Fallback to company timezone
            $profileController = new BusinessProfileController();
            $profileResponse   = $profileController->getBusinessProfile($request);
            $profile           = $profileResponse->getData(true);

            $timezoneId = $profile['data']['company']['timezone_id'] ?? null;
            if ($timezoneId) {
                $timezone = Timezone::find($timezoneId);
            }
        }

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
            'timezone_details' => $timezone ? [
                'id'           => $timezone->id,
                'name'         => $timezone->name,
                'offset'       => $timezone->offset,
                'abbreviation' => $timezone->abbreviation,
            ] : null,
            'meeting_duration' => !empty($this->meeting_duration) ? $this->formatMeetingDuration($this->meeting_duration) : '',
            'slot_interval'    => isset($this->slot_interval) ? $this->formatMeetingDuration($this->slot_interval) : '',
            'weekly_availability' => $this->weekly_availability,
            'widget_shape'     => $this->widget_shape,
            'meeting_colour'   => $this->meeting_colour,
            'type'             => $this->type,
            'logo'             => $this->logo ? $this->logo : null,
            'created_at'       => $this->created_at,
            "date_updated" => $this->updated_at ? $this->updated_at->format('F d, Y') : null,
            'team_member'      => new EmployeeResource($this->whenLoaded('teamMember')),
            'is_employee_default_calendar' => $this->is_employee_default_calendar,
        ];
    }

    private function formatMeetingDuration($duration)
    {
        // $duration is in HH:MM:SS (e.g. "01:30:00")
        [$hours, $minutes, $seconds] = explode(':', $duration);

        $response = [
            'value' => null,
            'unit' => null,
            'original_value' => $duration,
            'display_value' => null,
        ];

        if ((int)$hours > 0) {
            $response['value'] = (int)$hours;
            $response['unit'] = ((int)$hours > 1) ? 'hours' : 'hour';
        } elseif ((int)$minutes > 0) {
            $response['value'] = (int)$minutes;
            $response['unit'] = ((int)$minutes > 1) ? 'minutes' : 'minute';
        } elseif ((int)$seconds > 0) {
            $response['value'] = (int)$seconds;
            $response['unit'] = ((int)$seconds > 1) ? 'seconds' : 'second';
        } else {
            $response['value'] = 0;
            $response['unit'] = 'minutes';
        }

        // Final combined wording
        $response['display_value'] = $response['value'] . ' ' . $response['unit'];

        return $response;
    }
}

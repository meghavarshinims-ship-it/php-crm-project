<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Auth;
use Illuminate\Support\Facades\Storage;
use App\Models\Timezone;
use App\Http\Controllers\Api\BusinessProfileController;
use App\Helpers\DynamicTranslator;
use Carbon\Carbon;


class CalendarResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $translate = $request->get('translation', false);
        $lang = $request->get('lang', 'en');
        $view = $request->get('view', 'detail');

        if ($view === 'dropdown') {
            return [
                'id' => $this->id,
                'name' => $translate
                    ? DynamicTranslator::auto_translate($this->name, $lang)
                    : $this->name,
            ];
        }

        if ($view === 'list') {
            return [
                'id' => $this->id,
                'name' => $translate
                    ? DynamicTranslator::auto_translate($this->name, $lang)
                    : $this->name,
                
                'duration' => !empty($this->meeting_duration)
                    ? ($translate 
                        ? DynamicTranslator::auto_translate($this->formatMeetingDuration($this->meeting_duration)['display_value'], $lang) 
                        : $this->formatMeetingDuration($this->meeting_duration)['display_value'])
                    : null,

                'type' => $translate
                    ? DynamicTranslator::auto_translate($this->type, $lang)
                    : $this->type,

                'status' => $this->status,

                'date_updated' => $this->updated_at
                    ? Carbon::parse($this->updated_at)
                        ->locale($lang)
                        ->translatedFormat('F d, Y')
                    : null,
            ];
        }

        // Timezone logic (unchanged)
        $timezone = null;

        if (!empty($this->timezone_id)) {
            $timezone = Timezone::find($this->timezone_id);
        } else {
            $timezoneId = getUserOrCompanyTimezoneDetails();
            if ($timezoneId) {
                $timezone = Timezone::find($timezoneId);
            }
        }

        if ($timezone instanceof \Illuminate\Database\Eloquent\Collection) {
            $timezone = $timezone->first();
        }

        return [
            'id' => $this->id,

            'name' => $translate
                ? DynamicTranslator::auto_translate($this->name, $lang)
                : $this->name,

            'unique_id' => $this->unique_id,

            'description' => $this->description,

            'team_member_id' => $this->team_member_id,

            'custom_url' => $this->custom_url,

            'status' => $this->status,

            'is_archive' => $this->is_archive,

            'timezone_id' => $this->timezone_id,

            'timezone_details' => $timezone ? [
                'id' => $timezone->id,
                'name' => $timezone->name,
                'offset' => $timezone->offset,
                'abbreviation' => $timezone->abbreviation,
            ] : null,

            'meeting_duration' => !empty($this->meeting_duration)
                ? $this->formatMeetingDuration($this->meeting_duration, $translate, $lang)
                : null,

            'slot_interval' => !empty($this->slot_interval)
                ? $this->formatMeetingDuration($this->slot_interval, $translate, $lang)
                : null,

            'weekly_availability' => $this->weekly_availability,

            'widget_shape' => $this->widget_shape,

            'meeting_colour' => $this->meeting_colour,

            'type' => $translate
                ? DynamicTranslator::auto_translate($this->type, $lang)
                : $this->type,

            'logo' => $this->logo ?: null,

            'created_at' => $this->created_at,

            'date_updated' => $this->updated_at
                ? Carbon::parse($this->updated_at)
                    ->locale($lang)
                    ->translatedFormat('F d, Y')
                : null,

            'team_member' => new EmployeeResource($this->whenLoaded('teamMember')),

            'is_employee_default_calendar' => $this->is_employee_default_calendar,
        ];
    }

    private function formatMeetingDuration($duration, $translate = false, $lang = 'en')
    {
        [$hours, $minutes, $seconds] = explode(':', $duration);

        if ((int)$hours > 0) {
            $value = (int)$hours;
            $unit = $value > 1 ? 'hours' : 'hour';
        } elseif ((int)$minutes > 0) {
            $value = (int)$minutes;
            $unit = $value > 1 ? 'minutes' : 'minute';
        } else {
            $value = (int)$seconds;
            $unit = $value > 1 ? 'seconds' : 'second';
        }

        $displayValue = $value . ' ' . $unit;

        return [
            'value' => $value,
            'unit' => $translate
                ? DynamicTranslator::auto_translate($unit, $lang)
                : $unit,

            'original_value' => $duration,

            'display_value' => $translate
                ? DynamicTranslator::auto_translate($displayValue, $lang)
                : $displayValue,
        ];
    }
}

<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class EmailMarketingResource extends JsonResource
{
    protected $view;

    public function __construct($resource, $view = '')
    {
        parent::__construct($resource);
        $this->view = $view;
    }

    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
        $view = $request->get('view', $this->view ?: 'detail');

        if ($view === 'list') {
            return $this->transformList($lang, $translate);
        }

        return $this->transformDetail($lang, $translate);
    }

    /**
     * Transform for list view.
     */
    protected function transformList(string $lang, bool $translate): array
    {
        return [
            'id' => $this->id,
            'name' => $translate ? DynamicTranslator::auto_translate($this->name, $lang) : $this->name,
            'status' => $this->status,
            'is_active' => $this->is_active,
            'profile_id' => $this->profile_id,

            // Statistics / Metrics
            'leads_count' => $this->leads_count ?? 0,
            'contacts_count' => $this->contacts_count ?? 0,
            'track_count' => $this->track_count ?? 0,
            'replies_count' => $this->replies_count ?? 0,
            'positive_count' => $this->positive_count ?? 0,
            'emails_count' => $this->emails_count ?? 0,
            'progress' => $this->progress ?? 0,

            // Timestamps
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }

    /**
     * Transform for detailed view.
     */
    protected function transformDetail(string $lang, bool $translate): array
    {
        return [
            'id' => $this->id,
            'name' => $translate ? DynamicTranslator::auto_translate($this->name, $lang) : $this->name,
            'status' => $this->status,
            'is_active' => $this->is_active,
            'profile_id' => $this->profile_id,
            'timezone_id' => $this->timezone_id,
            'outside_timezone' => $this->outside_timezone,
            'mon' => $this->mon,
            'tue' => $this->tue,
            'wed' => $this->wed,
            'thu' => $this->thu,
            'fri' => $this->fri,
            'sat' => $this->sat,
            'sun' => $this->sun,
            'daily_start_time' => $this->daily_start_time,
            'daily_end_time' => $this->daily_end_time,
            'campaign_start_date' => $this->campaign_start_date,
            'campaign_end_date' => $this->campaign_end_date,
            'max_emails_per_day' => $this->max_emails_per_day,
            'max_new_leads_per_day' => $this->max_new_leads_per_day,
            'record_status' => $this->record_status,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,

            // Relationships
            'timezone' => new TimezoneResource($this->whenLoaded('timezone')),
            'settings' => new EmailMarketingSettingResource($this->whenLoaded('settings')),
        ];
    }
}

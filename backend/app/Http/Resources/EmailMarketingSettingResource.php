<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EmailMarketingSettingResource extends JsonResource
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
            'email_marketing_id' => $this->email_marketing_id,
            'esp_provider' => $this->esp_provider,
            'credentials' => $this->when($this->credentials, $this->credentials),
            'sending_email_accounts_tags' => $this->sending_email_accounts_tags,
            
            // Sending Preference
            'lead_prioritization' => $this->lead_prioritization,
            'variation_selection_mode' => $this->variation_selection_mode,
            'esp_matching' => $this->esp_matching,
            
            // Opportunity Value
            'opportunity_value' => $this->opportunity_value,
            
            // Safety Settings
            'stop_on_reply' => $this->stop_on_reply,
            'continue_on_ooo' => $this->continue_on_ooo,
            'stop_domain_on_reply' => $this->stop_domain_on_reply,
            'open_tracking' => $this->open_tracking,
            'unsubscribe_link' => $this->unsubscribe_link,
            'send_as_plain_text' => $this->send_as_plain_text,
            'send_to_risky' => $this->send_to_risky,
            'auto_pause_bounce' => $this->auto_pause_bounce,
            'bounce_pause_threshold' => $this->bounce_pause_threshold,
            'fallback_deleted' => $this->fallback_deleted,
            'fallback_errored' => $this->fallback_errored,
            
            // Timestamps
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}

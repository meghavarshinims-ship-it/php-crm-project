<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class EmailMarketingSettingBuilder extends Builder
{
    /**
     * Create a new instance of the builder
     */
    public function newInstance(Model $model = null, $fresh = false)
    {
        return new static($this->query, $model ?? $this->model);
    }

    /**
     * Filter settings by ESP provider
     */
    public function byProvider($provider)
    {
        return $this->where('esp_provider', $provider);
    }

    /**
     * Filter settings by email marketing campaign
     */
    public function forCampaign($campaignId)
    {
        return $this->where('email_marketing_id', $campaignId);
    }

    /**
     * Get settings with open tracking enabled
     */
    public function withTracking()
    {
        return $this->where('open_tracking', true);
    }

    /**
     * Get settings with unsubscribe links
     */
    public function withUnsubscribeLink()
    {
        return $this->where('unsubscribe_link', true);
    }

    /**
     * Get settings with reply tracking enabled
     */
    public function stopOnReply()
    {
        return $this->where('stop_on_reply', true);
    }

    /**
     * Filter by high priority leads
     */
    public function highPriority()
    {
        return $this->where('lead_prioritization', '>', 50);
    }

    /**
     * Filter by low priority leads
     */
    public function lowPriority()
    {
        return $this->where('lead_prioritization', '<', 50);
    }

    /**
     * Filter by variation selection mode
     */
    public function variationMode($mode)
    {
        return $this->where('variation_selection_mode', $mode);
    }

    /**
     * Get settings with ESP matching enabled
     */
    public function withEspMatching()
    {
        return $this->where('esp_matching', true);
    }

    /**
     * Get settings with auto pause on bounce
     */
    public function autoPauseBounce()
    {
        return $this->where('auto_pause_bounce', true);
    }

    /**
     * Get settings with risky recipient sending enabled
     */
    public function sendToRisky()
    {
        return $this->where('send_to_risky', true);
    }

    /**
     * Filter by bounce pause threshold
     */
    public function bouncePauseThreshold($threshold)
    {
        return $this->where('bounce_pause_threshold', '>=', $threshold);
    }

    /**
     * Get settings with plain text emails
     */
    public function plainTextOnly()
    {
        return $this->where('send_as_plain_text', true);
    }

    /**
     * Order by lead prioritization
     */
    public function orderByPriority()
    {
        return $this->orderBy('lead_prioritization', 'desc');
    }

    /**
     * Order by recently created
     */
    public function latest($column = 'created_at')
    {
        return parent::latest($column);
    }

    /**
     * Eager load campaign relationship
     */
    public function withCampaign()
    {
        return $this->with('emailMarketing');
    }
}

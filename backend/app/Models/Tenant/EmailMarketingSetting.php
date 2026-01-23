<?php

namespace App\Models\Tenant;

use App\Builders\EmailMarketingSettingBuilder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EmailMarketingSetting extends Model
{
    protected $table = 'email_marketing_settings';
    protected $connection = 'tenant';

    protected $fillable = [
        'email_marketing_id',
        'sending_email_accounts_tags',
        'esp_provider',
        'credentials',
        'lead_prioritization',
        'variation_selection_mode',
        'esp_matching',
        'opportunity_value',
        'stop_on_reply',
        'continue_on_ooo',
        'stop_domain_on_reply',
        'open_tracking',
        'unsubscribe_link',
        'send_as_plain_text',
        'send_to_risky',
        'auto_pause_bounce',
        'bounce_pause_threshold',
        'fallback_deleted',
        'fallback_errored',
    ];

    protected $casts = [
        'sending_email_accounts_tags' => 'json',
        'credentials' => 'json',
        'esp_matching' => 'boolean',
        'stop_on_reply' => 'boolean',
        'continue_on_ooo' => 'boolean',
        'stop_domain_on_reply' => 'boolean',
        'open_tracking' => 'boolean',
        'unsubscribe_link' => 'boolean',
        'send_as_plain_text' => 'boolean',
        'send_to_risky' => 'boolean',
        'auto_pause_bounce' => 'boolean',
        'fallback_deleted' => 'boolean',
        'fallback_errored' => 'boolean',
    ];
    public function newEloquentBuilder($query): EmailMarketingSettingBuilder
    {
        return new EmailMarketingSettingBuilder($query);
    }
    public function emailMarketing(): BelongsTo
    {
        return $this->belongsTo(EmailMarketing::class);
    }   
}

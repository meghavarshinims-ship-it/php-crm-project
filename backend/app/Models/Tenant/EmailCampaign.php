<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class EmailCampaign extends Model
{
    use HasFactory;


    protected $connection = 'tenant';

    protected $fillable = [
        'name',
        'subject',
        'description',
        'type',
        'status',
        'template_id',
        'recipient_criteria',
        'total_recipients',
        'scheduled_at',
        'sent_at',
        'created_by'
    ];

    protected $casts = [
        'recipient_criteria' => 'array',
        'scheduled_at' => 'datetime',
        'sent_at' => 'datetime',
    ];



    public function template(): BelongsTo
    {
        return $this->belongsTo(EmailTemplate::class);
    }

    public function recipients(): HasMany
    {
        return $this->hasMany(EmailCampaignRecipient::class, 'campaign_id');
    }

    public function statistics(): HasMany
    {
        return $this->hasMany(EmailStatistic::class, 'campaign_id');
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(TenantUser::class, 'created_by');
    }

    // Statistics helpers
    public function getSentCountAttribute()
    {
        return $this->recipients()->where('status', '!=', 'pending')->count();
    }

    public function getDeliveredCountAttribute()
    {
        return $this->recipients()->whereIn('status', ['delivered', 'opened', 'clicked'])->count();
    }

    public function getOpenedCountAttribute()
    {
        return $this->recipients()->whereIn('status', ['opened', 'clicked'])->count();
    }

    public function getClickedCountAttribute()
    {
        return $this->recipients()->where('status', 'clicked')->count();
    }

    public function getBouncedCountAttribute()
    {
        return $this->recipients()->where('status', 'bounced')->count();
    }

    public function getDeliveryRateAttribute()
    {
        $sent = $this->sent_count;
        return $sent > 0 ? round(($this->delivered_count / $sent) * 100, 2) : 0;
    }

    public function getOpenRateAttribute()
    {
        $delivered = $this->delivered_count;
        return $delivered > 0 ? round(($this->opened_count / $delivered) * 100, 2) : 0;
    }

    public function getClickRateAttribute()
    {
        $opened = $this->opened_count;
        return $opened > 0 ? round(($this->clicked_count / $opened) * 100, 2) : 0;
    }

    public function getBounceRateAttribute()
    {
        $sent = $this->sent_count;
        return $sent > 0 ? round(($this->bounced_count / $sent) * 100, 2) : 0;
    }
    public function getUnsubscribedCountAttribute(): int
    {
        return $this->recipients()->where('status', 'unsubscribed')->count();
    }

    public function getUnsubscribeRateAttribute(): float
    {
        $sent = $this->sent_count;
        $unsubscribed = $this->unsubscribed_count;

        return $sent > 0 ? round(($unsubscribed / $sent) * 100, 2) : 0;
    }

    public function sequenceStepCodes(): HasMany
    {
        return $this->hasMany(EmailMarketingSequenceStepCode::class, 'email_campaign_id');
    }
}

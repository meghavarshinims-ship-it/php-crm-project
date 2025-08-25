<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EmailStatistic extends Model
{
    use HasFactory;

    protected $connection = 'tenant';

    protected $fillable = [
        'campaign_id',
        'date',
        'sent_count',
        'delivered_count',
        'opened_count',
        'clicked_count',
        'bounced_count',
        'complained_count',
        'unsubscribed_count',
        'delivery_rate',
        'open_rate',
        'click_rate',
        'bounce_rate'
    ];

    protected $casts = [
        'date' => 'date',
        'delivery_rate' => 'decimal:2',
        'open_rate' => 'decimal:2',
        'click_rate' => 'decimal:2',
        'bounce_rate' => 'decimal:2',
    ];

    

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(EmailCampaign::class, 'campaign_id');
    }
}
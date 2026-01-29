<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EmailMarketingSequenceCode extends Model
{
    use HasFactory;

    protected $table = 'email_marketing_sequences_code';
    protected $connection = 'tenant';

    protected $fillable = [
        'email_marketing_sequence_id',
        'email_campaign_id',
        'template_id',
        'subject',
        'variation_name',
        'variation_code',
        'status',
        'created_by',
        'record_status'
    ];

    public function sequence(): BelongsTo
    {
        return $this->belongsTo(EmailMarketingSequence::class, 'email_marketing_sequence_id');
    }

    public function emailCampaign(): BelongsTo
    {
        return $this->belongsTo(EmailCampaign::class, 'email_campaign_id');
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(EmailTemplate::class, 'template_id');
    }
}

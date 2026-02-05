<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class EmailMarketingSequence extends Model
{
    use HasFactory;

    protected $table = 'email_marketing_sequences';
    protected $connection = 'tenant';

    protected $fillable = [
        'email_marketing_id',
        'step_number',
        'wait_duration',
        'wait_unit',
        'status',
        'created_by',
        'record_status'
    ];

    public function emailMarketing(): BelongsTo
    {
        return $this->belongsTo(EmailMarketing::class, 'email_marketing_id');
    }

    public function variationCodes(): HasMany
    {
        return $this->hasMany(EmailMarketingSequenceCode::class, 'email_marketing_sequence_id');
    }
}

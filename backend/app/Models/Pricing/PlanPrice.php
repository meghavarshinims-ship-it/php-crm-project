<?php

namespace App\Models\Pricing;

use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class PlanPrice extends Model
{
    use AuditableFieldsTrait, SoftDeletes;

    protected $connection = 'mysql';

    protected $guarded = ['id'];

    protected $casts = [
        'price' => 'decimal:2',
        'plan_id' => 'integer',
        'time_period_id' => 'integer',
    ];

    /**
     * Get the plan that owns this price
     */
    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    /**
     * Get the time period that owns this price
     */
    public function timePeriod(): BelongsTo
    {
        return $this->belongsTo(TimePeriod::class);
    }
}

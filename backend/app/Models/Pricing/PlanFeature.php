<?php

namespace App\Models\Pricing;

use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class PlanFeature extends Model
{
    use AuditableFieldsTrait, SoftDeletes;

    protected $connection = 'mysql';

    protected $guarded = ['id'];

    protected $casts = [
        'plan_id' => 'integer',
        'feature_id' => 'integer',
    ];

    /**
     * Get the plan that owns this feature
     */
    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    /**
     * Get the feature that owns this plan feature
     */
    public function feature(): BelongsTo
    {
        return $this->belongsTo(Feature::class);
    }
}

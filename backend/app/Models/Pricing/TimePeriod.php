<?php

namespace App\Models\Pricing;

use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class TimePeriod extends Model
{
    use AuditableFieldsTrait, SoftDeletes;

    protected $connection = 'mysql';

    protected $guarded = ['id'];

    protected $casts = [
        'duration_months' => 'integer',
        'discount_percent' => 'integer',
        'is_active' => 'boolean',
        'sort_order' => 'integer',
    ];

    /**
     * Get all plan prices for this time period
     */
    public function planPrices(): HasMany
    {
        return $this->hasMany(PlanPrice::class);
    }

    /**
     * Scope to get only active time periods
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', 1);
    }

    /**
     * Scope to order by sort order
     */
    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order');
    }
}

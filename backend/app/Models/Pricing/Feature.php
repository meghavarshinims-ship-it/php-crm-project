<?php

namespace App\Models\Pricing;

use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Feature extends Model
{
    use AuditableFieldsTrait, SoftDeletes;

    protected $connection = 'mysql';

    protected $guarded = ['id'];

    protected $casts = [
        'is_active' => 'boolean',
        'sort_order' => 'integer',
        'feature_section_id' => 'integer',
    ];

    /**
     * Get the section that owns this feature
     */
    public function featureSection(): BelongsTo
    {
        return $this->belongsTo(FeatureSection::class);
    }

    /**
     * Get all plan features for this feature
     */
    public function planFeatures(): HasMany
    {
        return $this->hasMany(PlanFeature::class);
    }

    /**
     * Scope to get only active features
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

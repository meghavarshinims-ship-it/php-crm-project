<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Builders\LotStatusBuilder;
use App\Traits\AuditableFieldsTrait;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
class LotStatus extends Model implements AuditableContract
{
    use HasFactory, SoftDeletes, AuditableFieldsTrait, Auditable;
    protected $connection = 'tenant';
    protected $fillable = [
        'name',
        'slug',
        'color',
        'sort_order',
        'is_active',
        'description'
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'sort_order' => 'integer'
    ];

    public function newEloquentBuilder($query): LotStatusBuilder
    {
        return new LotStatusBuilder($query);
    }

    public function lots()
    {
        return $this->hasMany(Lot::class);
    }

    // Scope for active statuses
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    // Scope for ordered by sort order
    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('name');
    }
}
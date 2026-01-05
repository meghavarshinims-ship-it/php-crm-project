<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class SavedRoute extends Model
{
    use SoftDeletes;

    protected $connection = 'tenant';

    protected $fillable = [
        'name',
        'route_date',
        'total_distance',
        'estimated_time',
        'created_by',
        'version',
    ];

    public function stops()
    {
        return $this->hasMany(SavedRouteStop::class, 'saved_route_id')->orderBy('stop_order');
    }

    public function creator()
    {
        return $this->belongsTo(Employee::class, 'created_by');
    }
}

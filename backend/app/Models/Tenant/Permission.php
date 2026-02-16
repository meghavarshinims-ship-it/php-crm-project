<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Permission extends Model
{
    protected $connection = 'tenant';

    protected $fillable = [
        'name',
        'display_name', 
        'description',
        'module',
        'action'
    ];

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'role_permissions');
    }

    /**
     * Get permissions grouped by module
     */
    public static function getGroupedPermissions(): array
    {
        return self::all()->groupBy('module')->map(function ($permissions) {
            return $permissions->groupBy('action');
        })->toArray();
    }
}
<?php

namespace App\Models\Tenant;

use App\Http\Requests\ModelHomeRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\SoftDeletes;

class ModelHome extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    protected static function booted()
    {
        static::deleting(function ($modelHome) {
            if ($modelHome->isForceDeleting()) {
                $modelHome->communities()->detach();
            } else {
                $modelHome->communities()->updateExistingPivot(
                    $modelHome->communities->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );
                
            }
        });
    }

    public function communities()
    {
        return $this->belongsToMany(Community::class, 'community_model_home', "mode_home_id", "community_id");
    }

    public static function createFromRequest(ModelHomeRequest $request)
    {
        $modelHome = self::create($request->validated());
        $modelHome->uploadFiles($request);
        return $community;
    }

    public function uploadFiles($request)
    {
        if ($request->hasFile('upload_file') && $request->filled('type')) {
            $type = $request->input('type'); // e.g. "photo", "elevation", "floor_plans"

            $this->addMediaFromRequest('upload_file')
                ->toMediaCollection($type);
        }

        return true;
    }

    public function updateFromRequest(ModelHomeRequest $request)
    {
        $this->update($request->validated());
        $this->uploadFiles($request);
        return $this;
        
    }
}
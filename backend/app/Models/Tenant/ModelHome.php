<?php

namespace App\Models\Tenant;

use App\Http\Requests\ModelHomeRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use App\Builders\ModelHomeBuilder;

class ModelHome extends Model implements HasMedia, AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable, InteractsWithMedia;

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

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('banner');
        $this->addMediaCollection('elevation');
        $this->addMediaCollection('floor_plan');
        $this->addMediaCollection('photos');
        $this->addMediaCollection('interior');
    }

    public function getImage($media)
    {
        $image = $this->getMedia($media)->first();
        if ($image) {
            return $image->getUrl();
        }

        return null;
    }


    public function communities()
    {
        return $this->belongsToMany(Community::class, 'community_model_home', "mode_home_id", "community_id");
    }

    // Use custom builder
    public function newEloquentBuilder($query)
    {
        return new ModelHomeBuilder($query);
    }


    public static function createFromRequest(ModelHomeRequest $request)
    {
        $modelHome = self::create($request->validated());
        $modelHome->uploadFiles($request);
        return $modelHome;
    }

    public function uploadFiles($request)
    {
        if ($request->banner) {
            $this->addMediaFromRequest('banner')->toMediaCollection("banner");
        }

        if ($request->elevation) {
            $this->addMediaFromRequest('elevation')->toMediaCollection("elevation");
        }

        if ($request->floor_plan) {
            $this->addMediaFromRequest('floor_plan')->toMediaCollection("floor_plan");
        }

        if ($request->photos) {
            $this->addMediaFromRequest('photos')->toMediaCollection("photos");
        }

        if ($request->interior) {
            $this->addMediaFromRequest('interior')->toMediaCollection("interior");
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
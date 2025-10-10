<?php
namespace App\Models\Tenant;
use App\Builders\HomeDesignBuilder;
use App\Http\Requests\HomeDesignRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
class HomeDesign extends Model implements HasMedia, AuditableContract
{
    use SoftDeletes, InteractsWithMedia, AuditableFieldsTrait, Auditable;
    protected $connection = 'tenant';
    protected $guarded = ["id"];
    public function resolveRouteBinding($value, $field = null)
    {
        $this->setConnection('tenant');
        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }
    protected static function booted()
    {
        static::deleting(function ($homeDesign) {
            if ($homeDesign->isForceDeleting()) {
                $homeDesign->communities()->detach();
            } else {
                $homeDesign->communities()->updateExistingPivot(
                    $homeDesign->communities->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );
            }
        });
    }
    public function newEloquentBuilder($builder)
    {
        return new HomeDesignBuilder($builder);
    }
    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('brochure');
        $this->addMediaCollection('home_design_files');
    }
    public function getImage($media)
    {
        $image = $this->getMedia($media)->first();
        return $image ? $image->getUrl() : null;
    }
    public function status()
    {
        return $this->belongsTo(HomeDesignStatus::class);
    }
    public function homeDesignStory()
    {
        return $this->belongsTo(HomeDesignStory::class);
    }

    public function homeDesignSeries()
    {
        return $this->belongsTo(HomeDesignSeries::class);
    }
    // Pivot table relation
    public function communities()
    {
        return $this->belongsToMany(
            Community::class,
            'home_design_community',
            'home_design_id',
            'community_id'
        )->withTimestamps()->withPivot('deleted_at');
    }
    public static function createFromRequest(HomeDesignRequest $request)
    {
        $homeDesign = self::create($request->getHomeDesignPayload());
        $homeDesign->uploadFiles($request);
        $homeDesign->syncRelations($request);
        return $homeDesign;
    }
    public function uploadFiles($request)
    {
        if ($request->hasFile('brochure')) {
            // Clear existing brochure before adding new one
            $this->clearMediaCollection('brochure');
            $this->addMediaFromRequest('brochure')->toMediaCollection("brochure");
        }
        return true;
    }
    public function updateFromRequest(HomeDesignRequest $request)
    {
        $this->update($request->getHomeDesignPayload());
        $this->uploadFiles($request); // Add this line
        $this->syncRelations($request);
        return $this;
    }
    public function syncRelations($request)
    {
        if ($request->communities) {
            $this->communities()->sync($request->communities);
        }
        return true;
    }
    public function files()
    {
        return $this->media()->where('collection_name', 'home_design_files');
    }
    /**
     * Get the first media details as a single JSON object
     *
     * @param string $collection
     * @return array|null
     */
    public function getMediaDetailsWithData(string $collection = 'brochure'): ?array
    {
        $media = $this->getMedia($collection)->first();
        if (!$media) {
            return null;
        }
        // Example: you can store these fields in your media when uploading
        // If they are currently in custom_properties, you can map them directly
        // Here, we assume you want: url, title, category, sort_order, is_online
        return [
            'url' => $media->getUrl(),
            'title' => $media->getCustomProperty('title', null),
            'category' => $media->getCustomProperty('category', null),
            'sort_order' => $media->getCustomProperty('sort_order', null),
            'is_online' => $media->getCustomProperty('is_online', null),
        ];
    }
    // Add this to your HomeDesign model
    public function orderedFiles()
    {
        return $this->files()
            ->orderByRaw("CAST(JSON_UNQUOTE(JSON_EXTRACT(custom_properties, '$.sort_order')) AS UNSIGNED) ASC");
    }
    public function scopeWithFilteredFiles($query, $categoryIds = [6, 7], $isOnline = true)
    {
        return $query->with([
            'files' => function ($query) use ($categoryIds, $isOnline) {
                // Category filter
                $query->where(function ($q) use ($categoryIds) {
                    foreach ($categoryIds as $categoryId) {
                        $q->orWhereRaw("JSON_UNQUOTE(JSON_EXTRACT(custom_properties, '$.category')) = ?", [$categoryId]);
                    }
                });

                // Online status filter
                $query->whereRaw("JSON_UNQUOTE(JSON_EXTRACT(custom_properties, '$.is_online')) = ?", [$isOnline ? '1' : '0']);

                // Ordering
                $query->orderByRaw("CAST(JSON_UNQUOTE(JSON_EXTRACT(custom_properties, '$.sort_order')) AS UNSIGNED) ASC");
            }
        ]);
    }
    // In your HomeDesign model

}

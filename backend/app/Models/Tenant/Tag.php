<?php

namespace App\Models\Tenant;

use App\Builders\TagBuilder;
use App\Http\Requests\TagRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\SoftDeletes;

class Tag extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = ['id'];

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    protected static function booted()
    {
        static::deleting(function ($tag) {
            if ($tag->isForceDeleting()) {
                $tag->contacts()->detach();
            } else {
                $tag->contacts()->updateExistingPivot(
                    $tag->contacts->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );
                
            }
        });
    }

    public function newEloquentBuilder($builder)
    {
        return new TagBuilder($builder);
    }
    
    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'contact_tag', "tag_id", "contact_id");
    }

    public function opportunities()
    {
        return $this->belongsToMany(Opportunity::class, 'opportunity_tag', "tag_id", "opportunity_id");
    }

    public static function createFromRequest(TagRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(TagRequest $request)
    {
        return $this->update($request->validated());
    }
}

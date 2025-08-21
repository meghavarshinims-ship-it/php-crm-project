<?php

namespace App\Models\Tenant;

use App\Builders\InterestedBuilder;
use App\Http\Requests\InterestedRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class Interested extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $table = "interested";

    protected $guarded = [
        "id"
    ];

    public function newEloquentBuilder($builder)
    {
        return new InterestedBuilder($builder);
    }

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public function opportunities()
    {
        return $this->hasMany(Opportunity::class);
    }

    public static function createFromRequest(InterestedRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(InterestedRequest $request)
    {
        return $this->update($request->validated());
    }
}
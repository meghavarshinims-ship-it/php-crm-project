<?php

namespace App\Models;

use App\Builders\BusinessRegionBuilder;
use App\Http\Requests\BusinesssRegionRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class BusinessRegion extends Model
{
    use AuditableFieldsTrait, SoftDeletes;

    protected $connection = 'mysql';

    protected $guarded = [
        "id"
    ];

    public function newEloquentBuilder($builder)
    {
        return new BusinessRegionBuilder($builder);
    }

    public static function createFromRequest(BusinesssRegionRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(BusinesssRegionRequest $request)
    {
        return $this->update($request->validated());
    }
}

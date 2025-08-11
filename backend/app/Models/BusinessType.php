<?php

namespace App\Models;

use App\Builders\BusinessTypeBuilder;
use App\Http\Requests\BusinessTypeRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class BusinessType extends Model
{
    use AuditableFieldsTrait, SoftDeletes;

    protected $connection = 'mysql';

    protected $guarded = [
        "id"
    ];

    public function newEloquentBuilder($builder)
    {
        return new BusinessTypeBuilder($builder);
    }

    public static function createFromRequest(BusinessTypeRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(BusinessTypeRequest $request)
    {
        return $this->update($request->validated());
    }
}

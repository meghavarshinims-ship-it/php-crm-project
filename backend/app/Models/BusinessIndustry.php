<?php

namespace App\Models;

use App\Builders\BusinessIndustryBuilder;
use App\Http\Requests\BusinessIndustryRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class BusinessIndustry extends Model
{
    use AuditableFieldsTrait, SoftDeletes;

    protected $connection = 'mysql';

    protected $guarded = [
        "id"
    ];

    public function newEloquentBuilder($builder)
    {
        return new BusinessIndustryBuilder($builder);
    }

    public static function createFromRequest(BusinessIndustryRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(BusinessIndustryRequest $request)
    {
        return $this->update($request->validated());
    }
}

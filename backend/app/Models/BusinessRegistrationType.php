<?php

namespace App\Models;

use App\Builders\BusinessRegistrationTypeBuilder;
use App\Http\Requests\BusinessRegistrationTypeRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class BusinessRegistrationType extends Model
{
    use AuditableFieldsTrait, SoftDeletes;

    protected $connection = 'mysql';

    protected $guarded = [
        "id"
    ];

    public function newEloquentBuilder($builder)
    {
        return new BusinessRegistrationTypeBuilder($builder);
    }

    public static function createFromRequest(BusinessRegistrationTypeRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(BusinessRegistrationTypeRequest $request)
    {
        return $this->update($request->validated());
    }
}

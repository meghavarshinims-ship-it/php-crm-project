<?php

namespace App\Models;

use App\Builders\TimezoneBuilder;
use App\Http\Requests\TimezoneRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Timezone extends Model
{
    use AuditableFieldsTrait, SoftDeletes;

    protected $connection = 'mysql';

    protected $guarded = [
        "id"
    ];

    public function newEloquentBuilder($builder)
    {
        return new TimezoneBuilder($builder);
    }

    public static function createFromRequest(TimezoneRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(TimezoneRequest $request)
    {
        return $this->update($request->validated());
    }
}

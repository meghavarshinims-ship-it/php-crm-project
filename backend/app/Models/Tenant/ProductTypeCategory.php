<?php

namespace App\Models\Tenant;

use App\Http\Requests\ProductTypeCategoryRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ProductTypeCategory extends Model
{
    use SoftDeletes, AuditableFieldsTrait;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public static function createFromRequest(ProductTypeCategoryRequest $request)
    {
        return self::create($request->validated());
    }

    public function updateFromRequest(ProductTypeCategoryRequest $request)
    {
        return $this->update($request->validated());
    }
}
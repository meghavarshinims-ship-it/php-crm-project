<?php

namespace App\Models\Tenant;

use App\Builders\TaskBuilder;
use App\Http\Requests\TaskRequest;
use Illuminate\Database\Eloquent\Model;
use App\Traits\AuditableFieldsTrait;
use App\Traits\AuditableTrait;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class Task extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, AuditableTrait;

    protected $connection = 'tenant';

    protected $guarded = [
        'id'
    ];

    protected $casts = [
        'start_date' => 'date',
        'due_date' => 'date',
    ];

    public function newEloquentBuilder($builder)
    {
        return new TaskBuilder($builder);
    }

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }

    public function opportunity()
    {
        return $this->belongsTo(Opportunity::class);
    }

    public function agent()
    {
        return $this->belongsTo(Employee::class, "agent_id");
    }

    public static function createFromRequest(TaskRequest $request)
    {
        return self::create($request->getTaskPayload());
    }

    public function updateFromRequest(TaskRequest $request)
    {
        return $this->update($request->getTaskPayload());
    }
}

<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Builders\OpportunityBuilder;
use App\Http\Requests\OpportunityRequest;
use App\Traits\AuditableFieldsTrait;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Arr;
use App\Builders\NotificationBuilder;
use App\Models\Tenant\Employee;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;

class Notification extends Model implements HasMedia, AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable, InteractsWithMedia;
    protected $connection = 'tenant';
    protected $fillable = [
        'related_model',
        'related_model_id',
        'title',
        'description',
        'type',
        'created_by_user_id',
        'assigned_to_user_id',
        'is_read',
        'is_updated',
        'is_deleted',
        'is_email_sent',
        'is_active',
    ];

    // Relationships
    public function createdBy()
    {
        return $this->belongsTo(Employee::class, 'created_by_user_id');
    }

    public function assignedTo()
    {
        return $this->belongsTo(Employee::class, 'assigned_to_user_id');
    }

    // Attach the custom builder
    public function newEloquentBuilder($query)
    {
        return new NotificationBuilder($query);
    }
}

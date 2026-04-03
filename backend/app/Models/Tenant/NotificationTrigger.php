<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Builders\NotificationTriggerBuilder;

class NotificationTrigger extends Model
{
    use SoftDeletes;

    protected $connection = 'tenant';

    protected $table = 'notification_triggers';

    protected $fillable = [
        'column_name',
        'notification_title',
        'notification_description',
        'sent_type',
        'recursive',
        'employee_id',
        'days',
        'record_status',
        'created_by',
        'created_ip',
        'updated_by',
        'updated_ip',
        'deleted_by',
        'deleted_ip',
    ];

    /**
     * Relationship to the Employee
     */
    public function employee()
    {
        return $this->belongsTo(Employee::class, 'employee_id');
    }

    /**
     * Use custom builder for filtering.
     */
    public function newEloquentBuilder($query)
    {
        return new NotificationTriggerBuilder($query);
    }
}

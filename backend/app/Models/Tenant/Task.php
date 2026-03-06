<?php

namespace App\Models\Tenant;

use App\Builders\TaskBuilder;
use App\Http\Requests\TaskRequest;
use Illuminate\Database\Eloquent\Model;
use App\Traits\AuditableFieldsTrait;
use App\Traits\AuditableTrait;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Arr;
use OwenIt\Auditing\Auditable;
use Spatie\MediaLibrary\HasMedia;
use App\Models\Tenant\CalendarAppointment;
use Spatie\MediaLibrary\InteractsWithMedia;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use App\Models\Tenant\Employee;

class Task extends Model implements AuditableContract, HasMedia
{
    use SoftDeletes, AuditableFieldsTrait, AuditableTrait, InteractsWithMedia;

    protected $connection = 'tenant';

    protected $guarded = [
        'id'
    ];

    protected $auditExclude = [
        'appointment_id',
        'appointment_start_time',
        'appointment_end_time',
        'record_status',
        'deleted_at',
        'updated_by',
        'updated_at',
        'deleted_by',
        'updated_ip',
        'deleted_ip',
        'created_ip',
        'created_by',
        'created_at'
    ];

    protected $casts = [
        'start_date' => 'date',
        'due_date' => 'date',
        'due_time' => 'datetime:H:i:s',
    ];

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('attachments');
    }

    public function getAttachmentsAttribute()
    {
        $data = $this->getMedia('attachments');

        $attachments = [];

        foreach ($data as $key => $attachment) {
            $attachments[$key]['id'] = $attachment->id;
            $attachments[$key]['type'] = $attachment->mime_type;
            $attachments[$key]['file_name'] = $attachment->file_name;
            $attachments[$key]['name'] = $attachment->name;
            $attachments[$key]['order_column'] = $attachment->order_column;
            $attachments[$key]['url'] = $attachment->getUrl();
        }

        return array_values(Arr::sort($attachments, function ($value) {
            return $value['order_column'];
        }));
    }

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

    public function appointment()
    {
        return $this->belongsTo(CalendarAppointment::class, 'appointment_id');
    }


    public function opportunity()
    {
        return $this->belongsTo(Opportunity::class);
    }

    public function agent()
    {
        return $this->belongsTo(Employee::class, "agent_id");
    }

    public function assignedTo()
    {
        return $this->belongsTo(Employee::class, 'assigned_to');
    }

    // Alias for clarity in eager loading (DashboardController expects 'assignee')
    public function assignee()
    {
        return $this->belongsTo(Employee::class, 'assigned_to');
    }

    public static function createFromRequest(TaskRequest $request)
    {
        $task = self::create($request->getTaskPayload());

        if ($request->hasFile('attachments') && is_array($request->attachments)) {
            foreach ($request->attachments as $key => $attachment) {
                $task->addMedia($attachment)
                    ->toMediaCollection('attachments');
            }
        }

        if ($request->contact_id) {
            $contact = Contact::find($request->contact_id);
            // auditRelationChange($contact, 'updated', 'tasks', null, 'Task Added', false);
        }
        
        if ($request->opportunity_id) {
            $opportunity = Opportunity::find($request->opportunity_id);
            // auditRelationChange($opportunity, 'updated', 'tasks', null, 'Task Added', false);
        }

        

        return $task;
    }

    public function updateFromRequest(TaskRequest $request)
    {
        
        $this->update($request->getTaskPayload());

        if ($request->hasFile('attachments')) {
            foreach ($request->attachments as $attachment) {
                $this->addMedia($attachment)->toMediaCollection('attachments');
            }
        }

        // -----------------------------------------------------
        // IMPORTANT:
        // Refresh media after uploading files so deletion works
        // -----------------------------------------------------
        $this->load('media');

        // -----------------------------------------------------
        // DELETE SELECTED ATTACHMENTS
        // -----------------------------------------------------
        if ($request->filled('attachments_to_delete') && is_array($request->attachments_to_delete)) {

            foreach ($request->attachments_to_delete as $mediaId) {

                $media = $this->getMedia('attachments')->where('id', $mediaId)->first();

                if ($media) {
                    $media->delete();
                }
            }
        }

        // Reload media again to return updated result to API
        $this->load('media');

        return $this;
    }
}

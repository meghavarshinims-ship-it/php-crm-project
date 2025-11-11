<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class EmailSequencesScheduled extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'email_sequences_scheduled';
    protected $connection = 'tenant';

    protected $fillable = [
        'trigger_for',
        'module_type',
        'module_id',
        'sequences_id',
        'status',
        'persentage_of_come',
        'record_status',
        'created_by',
        'created_ip',
        'updated_by',
        'updated_ip',
        'deleted_by',
        'deleted_ip',
    ];

    public function sequence()
    {
        return $this->belongsTo(EmailSequence::class, 'sequences_id');
    }
    public function steps()
    {
        return $this->hasMany(EmailSequencesScheduledStep::class, 'scheduled_id');
    }
    public function contact()
    {
        return $this->belongsTo(Contact::class, 'module_id');
    }
    public function notes()
    {
        return $this->belongsTo(Note::class, 'module_id');
    }
    // public function task()
    // {
    //     return $this->belongsTo(Task::class, 'module_id', 'id');
    // }
    // public function relatedModule()
    // {
    //     return match ($this->module_type) {
    //         'Contact' => $this->contact(),
    //         'Task'    => $this->task(),
    //         'Note'    => $this->notes(),
    //         default   => null,
    //     };
    // }
}

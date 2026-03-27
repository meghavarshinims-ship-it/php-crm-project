<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class EmailSequencesScheduledStep extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'email_scheduled_steps';
    protected $connection = 'tenant'; 

    protected $fillable = [
        'scheduled_id',
        'sequences_steps_id',
        'step_order',
        'execution_datetime',
        'email_sent',
        'message_id',
        'email_log_id',
        'record_status',
        'type',
        'created_by',
        'created_ip',
        'updated_by',
        'updated_ip',
        'deleted_by',
        'deleted_ip',
        'execution_datetime',
    ];

    /**
     * 🔗 Relation to parent Email Sequence (email_sequences)
     */
    public function sequence()
    {
        return $this->belongsTo(EmailSequencesScheduled::class, 'scheduled_id');
    }
    public function sequenceStep()
    {
        return $this->belongsTo(EmailSequencesStep::class, 'sequences_steps_id');
    }


    
}

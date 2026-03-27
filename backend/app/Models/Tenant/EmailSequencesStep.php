<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class EmailSequencesStep extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'email_sequences_steps';
    protected $connection = 'tenant';

    protected $casts = [
        'email_settings' => 'json',
        'content_setting' => 'json',
        'reply' => 'json'
    ];

    protected $fillable = [
        'system_type',
        'step_order',
        'content_type',
        'template_type',
        'template_id',
        'whatsapp_template_id',
        'sequences_id',
        'action_name',
        'from_name',
        'from_email',
        'email_settings',
        'content_setting',
        'cc',
        'bcc',
        'subject',
        'content_tags',
        'step_type',
        'wait_for',
        'wait_for_duration',
        'execution_time',
        'created_by',
        'created_ip',
        'record_status',
        'tag_id',
        'sent_limit',
        'content',
        'reply',
        'EmailSequencesStep_id',
    ];
    public function template()
    {
        return $this->belongsTo(EmailTemplate::class, 'template_id');
    }
    public function whatsappTemplate()
    {
        return $this->belongsTo(WhatsAppTemplate::class, 'whatsapp_template_id');
    }

    public function sequence()
    {
        return $this->belongsTo(EmailSequence::class, 'sequences_id');
    }

    public function tags()
    {
        return $this->belongsToMany(Tag::class, 'email_sequence_step_tags', 'email_sequences_step_id', 'tag_id')
            ->withTimestamps();
    }
}

<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\Timezone;
use App\Builders\EmailSequenceBuilder;

class EmailSequence extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'email_sequences';
    protected $connection = 'tenant';

    protected $fillable = [
        'name',
        'trigger_event',
        'status',
        'total_enrolled',
        'active_enrolled',
        'emails_delivered',
        'emails_opened',
        'emails_clicked',
        'emails_replied',
        'emails_bounced',
        'allow_reentry',
        'allow_multiple_opportunities',
        'stop_on_response',
        'timezone_id',
        'specific_time',
        'start_time',
        'end_time',
        'include_sunday',
        'include_monday',
        'include_tuesday',
        'include_wednesday',
        'include_thursday',
        'include_friday',
        'include_saturday',
        'from_name',
        'from_email',
        'from_number',
        'mark_as_read',
        'record_status',
        'created_by',
        'created_ip',
        'updated_by',
        'updated_ip',
        'deleted_by',
        'deleted_ip',
    ];

    public function delete()
    {
        $this->record_status = 0;
        $this->deleted_by = auth()->id() ?? null;
        $this->deleted_ip = request()->ip();
        $this->save();

        return parent::delete();
    }

    public function restore()
    {
        $this->record_status = 1;
        $this->deleted_by = null;
        $this->deleted_ip = null;
        $this->save();

        return parent::restore();
    }


    protected $casts = [
        'allow_reentry' => 'boolean',
        'allow_multiple_opportunities' => 'boolean',
        'stop_on_response' => 'boolean',
        'specific_time' => 'boolean',
        'include_sunday' => 'boolean',
        'include_monday' => 'boolean',
        'include_tuesday' => 'boolean',
        'include_wednesday' => 'boolean',
        'include_thursday' => 'boolean',
        'include_friday' => 'boolean',
        'include_saturday' => 'boolean',
        'mark_as_read' => 'boolean',
    ];

    protected $dates = [
        'created_at',
        'updated_at',
        'deleted_at',
    ];

    public function newEloquentBuilder($query)
    {
        return new EmailSequenceBuilder($query);
    }

    public function timezone()
    {
        return $this->belongsTo(Timezone::class, 'timezone_id');
    }
    public function schedules()
    {
        return $this->hasMany(EmailSequencesScheduled::class, 'sequences_id');
    }
    public function sequencesstep()
    {
        return $this->hasMany(EmailSequencesStep::class, 'sequences_id')
            ->orderBy('step_order', 'asc');
    }
    public function scopeShowType($query, $type = 'full')
    {
        $query->withTrashed();
        if (strtolower($type) === 'sequencetabel') {
            return $query->select('id', 'name', 'timezone_id')
                ->withBasicRelations()
                ->active();
        }
        if (strtolower($type) === 'sequencestep') {

            return $query->withSequencesStepRelation();
        }
    }
}

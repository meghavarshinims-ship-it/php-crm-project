<?php

namespace App\Models\Tenant;

use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Traits\AuditableTrait;

class Call extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, AuditableTrait;

    protected $connection = 'tenant';

    protected $guarded = [
        'id',
    ];

    protected $casts = [
        'call_start_time' => 'datetime',
        'call_end_time' => 'datetime',
        'tags' => 'array',
        'twilio_response' => 'array',
        'is_recorded' => 'boolean',
        'price' => 'decimal:6'
    ];

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    // Relationships
    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }

    public function createdBy()
    {
        return $this->belongsTo(Employee::class, 'created_by');
    }

    public function updatedBy()
    {
        return $this->belongsTo(Employee::class, 'updated_by');
    }

    // Scopes
    public function scopeInbound($query)
    {
        return $query->where('direction', 'inbound');
    }

    public function scopeOutbound($query)
    {
        return $query->where('direction', 'outbound');
    }

    public function scopeRecorded($query)
    {
        return $query->where('is_recorded', true);
    }

    public function scopeByStatus($query, $status)
    {
        return $query->where('status', $status);
    }

    // Constants
    const DIRECTION_INBOUND = 'inbound';
    const DIRECTION_OUTBOUND = 'outbound';
    const DIRECTION_OUTBOUND_API = 'outbound-api';

    const STATUS_INITIATED = 'initiated';
    const STATUS_RINGING = 'ringing';
    const STATUS_ANSWERED = 'answered';
    const STATUS_COMPLETED = 'completed';
    const STATUS_BUSY = 'busy';
    const STATUS_FAILED = 'failed';
    const STATUS_NO_ANSWER = 'no-answer';
    const STATUS_CANCELED = 'canceled';

    const CALL_TYPE_INBOUND = 'inbound';
    const CALL_TYPE_OUTBOUND = 'outbound';
    const CALL_TYPE_OUTBOUND_API = 'outbound-api';

    const RECORDING_STATUS_PENDING = 'pending';
    const RECORDING_STATUS_COMPLETED = 'completed';
    const RECORDING_STATUS_FAILED = 'failed';

    // Helper methods
    public function isInbound()
    {
        return $this->direction === self::DIRECTION_INBOUND;
    }

    public function isOutbound()
    {
        return in_array($this->direction, [self::DIRECTION_OUTBOUND, self::DIRECTION_OUTBOUND_API]);
    }

    public function isAnswered()
    {
        return $this->status === self::STATUS_ANSWERED || $this->status === self::STATUS_COMPLETED;
    }

    public function isCompleted()
    {
        return $this->status === self::STATUS_COMPLETED;
    }

    public function isRecorded()
    {
        return $this->is_recorded && !empty($this->recording_url);
    }

    public function getFormattedDuration()
    {
        if (!$this->duration) return '0:00';
        
        $minutes = floor($this->duration / 60);
        $seconds = $this->duration % 60;
        
        return sprintf('%d:%02d', $minutes, $seconds);
    }

    public function getFormattedPrice()
    {
        if (!$this->price) return '$0.00';
        
        return '$' . number_format($this->price, 4);
    }
}

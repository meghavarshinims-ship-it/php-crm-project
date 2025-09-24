<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Traits\AuditableFieldsTrait;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
class PreConstructionSchedule extends Model implements AuditableContract
{
    use HasFactory, SoftDeletes, AuditableFieldsTrait, Auditable;
    protected $connection = 'tenant';
    protected $fillable = [
        'lot_id', 'construction_meeting_scheduled', 'construction_meeting_held',
        'redesign_start_date', 'redesign_finish_date', 'projected_packet_prep_date',
        'packet_prep_completed_date', 'notes'
    ];

    protected $casts = [
        'construction_meeting_scheduled' => 'date',
        'construction_meeting_held' => 'date',
        'redesign_start_date' => 'date',
        'redesign_finish_date' => 'date',
        'projected_packet_prep_date' => 'date',
        'packet_prep_completed_date' => 'date',
    ];

    public function lot()
    {
        return $this->belongsTo(Lot::class);
    }
}
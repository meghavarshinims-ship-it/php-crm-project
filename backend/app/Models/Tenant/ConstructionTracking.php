<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Traits\AuditableFieldsTrait;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
class ConstructionTracking extends Model implements AuditableContract
{
    use HasFactory, SoftDeletes, AuditableFieldsTrait, Auditable;
    protected $connection = 'tenant';
    protected $fillable = [
        'lot_id', 'construction_status', 'permit_number', 'permit_issued_date',
        'start_date', 'dig_date', 'footing_date', 'foundation_date', 'framing_date',
        'roofing_date', 'four_way_date', 'city_final_date', 'finishing_date',
        'estimated_completion_date', 'estimated_move_in_date', 'final_move_in_date',
        'construction_completed_date', 'supervisor_id', 'notes'
    ];

    protected $casts = [
        'permit_issued_date' => 'date',
        'start_date' => 'date',
        'dig_date' => 'date',
        'footing_date' => 'date',
        'foundation_date' => 'date',
        'framing_date' => 'date',
        'roofing_date' => 'date',
        'four_way_date' => 'date',
        'city_final_date' => 'date',
        'finishing_date' => 'date',
        'estimated_completion_date' => 'date',
        'estimated_move_in_date' => 'date',
        'final_move_in_date' => 'date',
        'construction_completed_date' => 'date',
    ];

    public function lot()
    {
        return $this->belongsTo(Lot::class);
    }

    public function supervisor()
    {
        return $this->belongsTo(Employee::class, 'supervisor_id');
    }
}
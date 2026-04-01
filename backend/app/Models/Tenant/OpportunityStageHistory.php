<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class OpportunityStageHistory extends Model
{
    protected $connection = 'tenant';

    protected $fillable = [
        'opportunity_id',
        'pipline_id',
        'opportunity_stage_id',
        'entered_at',
        'exited_at',
        'duration_days',
    ];

    protected $casts = [
        'entered_at' => 'datetime',
        'exited_at' => 'datetime',
    ];

    public function opportunity()
    {
        return $this->belongsTo(Opportunity::class);
    }

    public function pipline()
    {
        return $this->belongsTo(Pipline::class);
    }

    public function stage()
    {
        return $this->belongsTo(OpportunityStage::class, 'opportunity_stage_id');
    }
}

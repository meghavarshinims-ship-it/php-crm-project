<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use App\Models\Tenant\Employee;
use App\Models\Tenant\Pipeline;
class PipelineShare extends Model
{
    protected $table = 'pipeline_user';

    protected $fillable = [
        'pipeline_id',
        'user_id',
        'added_by',
        'record_status'
    ];
    protected $guarded = [];
    public $timestamps = true;
    public function pipeline()
    {
        // ✅ the FK on pipeline_user is pipeline_id
        return $this->belongsTo(Pipeline::class, 'pipeline_id');
    }
   
   
}

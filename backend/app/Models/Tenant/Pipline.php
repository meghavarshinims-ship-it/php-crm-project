<?php

namespace App\Models\Tenant;

use App\Builders\PiplineBuilder;
use App\Http\Requests\PiplineRequest;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use App\Models\Tenant\PipelineShare;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class Pipline extends Model implements AuditableContract
{
    use SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function newEloquentBuilder($builder)
    {
        return new PiplineBuilder($builder);
    }

    public function stages()
    {
        return $this->hasMany(OpportunityStage::class, "pipline_id");
    }
    public function shares()
    {
        return $this->hasMany(PipelineShare::class, 'pipeline_id');
    }

    public function opportunities()
    {
        return $this->hasMany(Opportunity::class, 'pipline_id');
    }

    /**
     * Get the employee (agent) who created this pipeline.
     */
    public function agent()
    {
        return $this->belongsTo(Employee::class, "created_by");
    }

    public function createdBy()
    {
        return $this->belongsTo(Employee::class, "created_by");
    }

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public static function createFromRequest(PiplineRequest $request)
    {
        $pipline = self::create($request->getPiplinePayload());

        $stages = $request->get("stages");
        
        if ($stages) {
            foreach ($stages as $stage) {
                // Handle both array format (with id, name, order) and string format
                if (is_array($stage)) {
                    $pipline->stages()->create([
                        "name" => $stage["name"],
                        "order" => $stage["order"] ?? 0
                    ]);
                } else {
                    $stageName = trim((string) $stage);
                    $pipline->stages()->create([
                        "name" => $stageName,
                        "order" => 0
                    ]);
                }
            }
        }

        return $pipline;
    }

    public function updateFromRequest(PiplineRequest $request)
    {
        $this->update($request->getPiplinePayload());

        $delete_stage_ids = $request->get('delete_stage_ids');
        if (!empty($delete_stage_ids) && is_array($delete_stage_ids)) {
             OpportunityStage::where('pipline_id', $this->id)
                ->whereIn('id', $delete_stage_ids)
                ->delete();
        }

        $stages = $request->get("stages");

        if ($stages) {
            foreach ($stages as $requestStage) {
                $stage = OpportunityStage::where("pipline_id", $this->id)
                    ->where("id", $requestStage["id"])
                    ->first();

                if ($stage) {
                    $stage->update([
                        "name" => $requestStage["name"],
                        "order" => $requestStage["order"] ?? $stage->order
                    ]);
                } else {
                    $this->stages()->create([
                        "name" => $requestStage["name"],
                        "order" => $requestStage["order"] ?? 0
                    ]);
                }
            }
        }

        return $this;
    }
}

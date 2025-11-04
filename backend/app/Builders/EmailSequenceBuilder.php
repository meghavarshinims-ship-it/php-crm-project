<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class EmailSequenceBuilder extends Builder
{
    public function active()
    {
        return $this->where('record_status', 1);
    }

    public function withTimezoneRelation()
    {
        return $this->with('timezone');
    }
    public function withSequencesStepRelation()
    {
        return $this->with('sequencesstep.template');
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('name')) {
            $this->where('name', 'LIKE', '%' . $filters->get('name') . '%');
        }

        if ($filters->has('status')) {
            $this->where('status', $filters->get('status'));
        }

        return $this;
    }

    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }
    public function withBasicRelations()
    {

        return $this->with([
            'schedules' => function ($query) {
                $query->select('id', 'sequences_id', 'module_type', 'module_id', 'trigger_for')
                    ->with([
                        'contact' => function ($contactQuery) {
                            $contactQuery->select('id','first_name', 'last_name', 'email');
                        },
                        'steps' => function ($stepQuery) {
                            $stepQuery->select(
                                'id',
                                'scheduled_id',
                                'step_order',
                                'execution_date',
                                'execution_time',
                                'email_sent',
                                'updated_at',
                                'sequences_steps_id'
                            )
                                ->with([
                                    'sequenceStep:id,template_id',
                                    'sequenceStep.template:id,template_name',
                                ]);
                        },
                    ]);
            },
        ]);
    }
}

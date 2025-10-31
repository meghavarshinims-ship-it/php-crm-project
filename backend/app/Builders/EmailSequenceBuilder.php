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
        return $this->with('sequencesstep');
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
}

<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class OpportunityStageBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }

    public function whereName($name)
    {
        return $this->where(function ($query) use ($name) {
            $query->where('name', 'LIKE', '%' . $name . '%');
        });
    }

    public function wherePipline($piplineId)
    {
        return $this->where('pipline_id', $piplineId);
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('name')) {
            $this->whereName($filters->get('name'));
        }

        if ($filters->has('pipline_id')) {
            $this->wherePipline($filters->get('pipline_id'));
        }

        return $this;
    }
}
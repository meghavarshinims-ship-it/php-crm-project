<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class OpportunityStatusBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }

    public function whereStatus($status)
    {
        return $this->where(function ($query) use ($status) {
            $query->where('status', 'LIKE', '%' . $status . '%');
        });
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('status')) {
            $this->whereStatus($filters->get('status'));
        }

        return $this;
    }
}
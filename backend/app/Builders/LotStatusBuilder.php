<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class LotStatusBuilder extends Builder
{
    public function paginateData($limit)
    {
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

    public function whereActive($isActive = true)
    {
        return $this->where('is_active', $isActive);
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('name')) {
            $this->whereName($filters->get('name'));
        }

        if ($filters->has('is_active')) {
            $this->whereActive($filters->get('is_active'));
        }

        if ($filters->get('order_by_field')) {
            $orderBy = $filters->get('order_by') ?? 'asc';
            $this->orderBy($filters->get('order_by_field'), $orderBy);
        } else {
            $this->orderBy('sort_order')->orderBy('name');
        }

        return $this;
    }
}
<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class CommunityBuilder extends Builder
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

    public function whereOrder($orderByField, $orderBy)
    {
        return $this->orderBy($orderByField, $orderBy);
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('name')) {
            $this->whereName($filters->get('name'));
        }

        if ($filters->get('order_by_field')) {
            $orderBy = $filters->get('order_by') ?? 'desc';
            $this->whereOrder($filters->get('order_by_field'), $orderBy);
        }

        return $this;
    }
}
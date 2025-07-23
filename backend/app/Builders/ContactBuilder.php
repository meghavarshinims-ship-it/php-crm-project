<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class ContactBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }

    public function whereSearch($search)
    {
        return $this->where(function ($query) use ($search) {
            $query->where('first_name', 'LIKE', '%' . $search . '%')
                ->orWhere('last_name', 'LIKE', '%' . $search . '%')
                ->orWhere('email', 'LIKE', '%' . $search . '%');
        });
    }

    public function whereOrder($orderByField, $orderBy)
    {
        return $this->orderBy($orderByField, $orderBy);
    }

    public function whereSellThrough($sellThrough)
    {
        $this->where('sell_through', (bool) $sellThrough);
    }

    public function whereLeaseThrough($leaseThrough)
    {
        $this->where('lease_through', (bool) $leaseThrough);
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('search')) {
            $this->whereSearch($filters->get('search'));
        }

        if ($filters->get('order_by_field')) {
            $orderBy = $filters->get('order_by') ?? 'desc';
            $this->whereOrder($filters->get('order_by_field'), $orderBy);
        }

        if ($filters->get('sell_through')) {
            $this->whereSellThrough($filters->get('sell_through'));
        }

        if ($filters->get('lease_through')) {
            $this->whereLeaseThrough($filters->get('lease_through'));
        }

        return $this;
    }
}
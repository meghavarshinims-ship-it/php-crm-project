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

    public function wherePriceRange($priceRangeId)
    {
        return $this->where('price_range_id', $priceRangeId);
    }

    public function whereStatus($statusId)
    {
        return $this->where('status_id', $statusId);
    }

    public function whereRegion($regionId)
    {
        return $this->where('region_id', $regionId);
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('name')) {
            $this->whereName($filters->get('name'));
        }

        if ($filters->has('price_range_id')) {
            $this->wherePriceRange($filters->get('price_range_id'));
        }

        if ($filters->has('status_id')) {
            $this->whereStatus($filters->get('status_id'));
        }

        if ($filters->has('region_id')) {
            $this->whereRegion($filters->get('region_id'));
        }

        if ($filters->get('order_by_field')) {
            $orderBy = $filters->get('order_by') ?? 'desc';
            $this->whereOrder($filters->get('order_by_field'), $orderBy);
        }

        return $this;
    }
}
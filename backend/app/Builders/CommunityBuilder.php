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

    public function wherePriceRange($priceRangeName)
    {
        return $this->whereHas('priceRange', function ($query) use ($priceRangeName) {
            $query->where('range', 'LIKE', '%' . $priceRangeName . '%');
        });
    }

    public function whereStatus($statusName)
    {
        return $this->whereHas('status', function ($query) use ($statusName) {
            $query->where('id', '=', $statusName);

      });
    }

    public function whereStatusAI($statusAI)
    {
        return $this->where('status_c', '=', $statusAI);
    }

     public function whereRegion($region_id)
    {
        return $this->where('region_id', '=', $region_id);
    }


    public function whereAgent($sales_agent_id)
    {
        return $this->where('sales_agent_id', '=', $sales_agent_id);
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

         if ($filters->has('region_id')) {
            $this->whereRegion($filters->get('region_id'));
        }

         if ($filters->has('sales_agent_id')) {
            $this->whereAgent($filters->get('sales_agent_id'));
        }

        if ($filters->has('status_c')) {
           $this->whereStatusAI($filters->get('status_c'));
        }

        if ($filters->has('status_id')) {
            $this->whereStatus($filters->get('status_id'));
        }

    

        if ($filters->get('order_by_field')) {
            $orderBy = $filters->get('order_by') ?? 'desc';
            $this->whereOrder($filters->get('order_by_field'), $orderBy);
        }

        return $this;
    }
}
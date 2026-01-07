<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class TagBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }
   public function orderByLatestWithName($sort_by)
    {
        return $this->orderBy('name', $sort_by);
    } 
    
    
    public function orderByLatestOnly()
    {
        // Just latest without alphabetical sorting
        return $this->latest();
    }

    public function whereName($name)
    {
        return $this->where(function ($query) use ($name) {
            $query->where('name', 'LIKE', '%' . $name . '%');
        });
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('name')) {
            $this->whereName($filters->get('name'));
        }
           if ($filters->has('sort_by') && $filters->get('sort_by')) {
            
            $this->orderByLatestWithName($filters->get('sort_by','asc'));
        }

        return $this;
    }
}
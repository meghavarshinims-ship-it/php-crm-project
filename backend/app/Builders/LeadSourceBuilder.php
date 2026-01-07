<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class LeadSourceBuilder extends Builder
{
    /**
     * Paginate or return all results.
     */
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit === 'all') {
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
        return $this->latest();
    }
    /**
     * Filter by name.
     */
    public function whereName(string $name)
    {
        return $this->where('name', 'LIKE', '%' . $name . '%');
    }

    /**
     * Filter by status (active/inactive).
     */
    public function whereStatus(string $status)
    {
        return $this->where('status', $status);
    }

    /**
     * Global search across name and description.
     */
    public function search(string $term)
    {
        return $this->where(function ($query) use ($term) {
            $query->where('name', 'LIKE', "%{$term}%")
                  ->orWhere('description', 'LIKE', "%{$term}%");
        });
    }

    /**
     * Apply filters from API request.
     */
    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('name') && $filters->get('name')) {
            $this->whereName($filters->get('name'));
        }

        if ($filters->has('status') && $filters->get('status')) {
            $this->whereStatus($filters->get('status'));
        }

        if ($filters->has('q') && $filters->get('q')) {
            $this->search($filters->get('q'));
        }
        if ($filters->has('sort_by') && $filters->get('sort_by')) {
            
            $this->orderByLatestWithName($filters->get('sort_by','asc'));
        }
        return $this;
    }
}

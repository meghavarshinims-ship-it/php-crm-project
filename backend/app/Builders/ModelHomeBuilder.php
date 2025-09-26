<?php
namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class ModelHomeBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit === 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }

    public function applyFilters(array $filters)
    {
        return $this
            ->when(!empty($filters['search']), function ($q) use ($filters) {
                $q->where(function ($q2) use ($filters) {
                    $q2->where('name', 'like', '%' . $filters['search'] . '%')
                       ->orWhere('mode_home_id', 'like', '%' . $filters['search'] . '%');
                });
            })
            ->when(!empty($filters['community_id']), function ($q) use ($filters) {
                $q->where('community_id', $filters['community_id']);
            })
            ->when(!empty($filters['design_id']), function ($q) use ($filters) {
                $q->where('design_id', $filters['design_id']);
            })
            ->when(!empty($filters['status']), function ($q) use ($filters) {
                $q->where('status', $filters['status']);
            });
    }
}


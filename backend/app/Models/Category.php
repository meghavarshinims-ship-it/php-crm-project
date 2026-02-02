<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Category extends Model
{
    protected $fillable = ['name', 'group'];

    /**
     * Apply filters
     */
    public function scopeApplyFilters($query, array $filters)
    {
        $query->orderBy('group');

        if (!empty($filters['sort_by'])) {
            $sortBy = in_array($filters['sort_by'], ['asc', 'desc'])
                ? $filters['sort_by']
                : 'asc';

            $query->orderBy('name', $sortBy);
        } else {
            $query->orderByDesc('created_at');
        }

        return $query;
    }
}

<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class EmailLogBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->cursorPaginate($limit);
    }

    public function whereSearch($search)
    {
        return $this->whereRaw(
            "MATCH(subject, body, to_email, connected_email) AGAINST(? IN BOOLEAN MODE)", 
            [$search . '*']
        );
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->get('search')) {
            $this->whereSearch($filters->get('search'));
        }

        if ($filters->get('subject')) {
            $this->whereSubject($filters->get('subject'));
        }

        if ($filters->has('is_read') && !is_null($filters->get('is_read'))) {
            $this->where('is_read', $filters->get('is_read'));
        }

        return $this;
    }
}
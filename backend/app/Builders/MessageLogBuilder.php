<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class MessageLogBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }

    public function whereSubject($subject)
    {
        return $this->where(function ($query) use ($subject) {
            $query->where('subject', 'LIKE', '%' . $subject . '%');
        });
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->get('subject')) {
            $this->whereSubject($filters->get('subject'));
        }

        return $this;
    }
}
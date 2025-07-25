<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class NoteBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }

    public function whereNote($note)
    {
        return $this->where(function ($query) use ($note) {
            $query->where('note', 'LIKE', '%' . $note . '%');
        });
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('note')) {
            $this->whereNote($filters->get('note'));
        }

        return $this;
    }
}
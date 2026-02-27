<?php

namespace App\Builders;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Log;


class TaskBuilder extends Builder
{  
    public function onlyPending()
    {
        return $this->whereNotIn('status', ['done', 'completed']);
    }


    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }

    public function whereTitle($title)
    {
        return $this->where(function ($query) use ($title) {
            $query->where('title', 'LIKE', '%' . $title . '%');
        });
    }

public function whereTaskFilter($filter)
{
    $timezone = getUserOrCompanyTimezone();
    $today = Carbon::now($timezone)->toDateString();

    if ($filter == 'today') {

        $this->whereDate('due_date', $today);

    } elseif ($filter == 'upcoming') {

        $this->whereDate('due_date', '>', $today);

    } elseif ($filter == 'overdue') {

        $this->whereDate('due_date', '<', $today);

    }

    return $this;
}



    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('title')) {
            $this->whereTitle($filters->get('title'));
        }

        if ($filters->has('status')) {
            $this->where('status', $filters->get('status'));
        }

       if ($filters->has('task_filter')) {
            $this->whereTaskFilter($filters->get('task_filter'));
        }

        return $this;
    }
}

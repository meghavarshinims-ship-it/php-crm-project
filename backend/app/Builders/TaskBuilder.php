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

    Log::info('User Timezone', [
        'timezone' => $timezone
    ]);

    $now = Carbon::now($timezone);

    $todayDate = $now->toDateString();
    $currentTimeString = $now->format('H:i:s');
    $startOfMonthDate = $now->copy()->startOfMonth()->toDateString();
    $endOfMonthDate = $now->copy()->endOfMonth()->toDateString();

    Log::info('Task Filter Debug', [
        'filter' => $filter,
        'timezone' => $timezone,
        'current_time' => $currentTimeString,
        'today_date' => $todayDate,
        'start_of_month' => $startOfMonthDate,
        'end_of_month' => $endOfMonthDate,
    ]);

    if ($filter == 'today') {

        Log::info('Today Filter Triggered', [
            'today_date' => $todayDate,
            'current_time' => $currentTimeString,
        ]);

        $this->whereDate('due_date', $todayDate)
            ->where(function ($q) use ($currentTimeString) {
                $q->whereNull('end_time')
                  ->orWhere('end_time', '>=', $currentTimeString);
            });

    } elseif ($filter == 'upcoming') {
        $this->whereDate('due_date', '>', $todayDate)
            ->whereDate('due_date', '<=', $endOfMonthDate);

    } elseif ($filter == 'overdue') {
        $this->where(function ($q) use ($startOfMonthDate, $todayDate, $currentTimeString) {

            $q->where(function ($q2) use ($startOfMonthDate, $todayDate) {
                $q2->whereDate('due_date', '<', $todayDate)
                   ->whereDate('due_date', '>=', $startOfMonthDate);
            });

            $q->orWhere(function ($q2) use ($todayDate, $currentTimeString) {
                $q2->whereDate('due_date', $todayDate)
                   ->whereNotNull('end_time')
                   ->where('end_time', '<', $currentTimeString);
            });
        });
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
            $filter = $filters->get('task_filter');
            $this->whereTaskFilter($filter);
        }

        return $this;
    }
}

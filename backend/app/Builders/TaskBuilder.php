<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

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
            $timezone = request()->header('timezone') ?? $filters->get('timezone');
            if (!$timezone) {
                $timezone = function_exists('getUserOrCompanyTimezone') ? getUserOrCompanyTimezone() : 'Asia/Kolkata';
            }
            if (empty($timezone) || $timezone === 'UTC') {
                $timezone = 'Asia/Kolkata';
            }
            $now = \Carbon\Carbon::now($timezone);
            $today = $now->copy()->startOfDay();
            $currentTimeString = $now->toTimeString();
            $startOfMonth = $now->copy()->startOfMonth();
            $endOfMonth = $now->copy()->endOfMonth();

            if ($filter == 'today') {
                $this->whereDate('due_date', $today)
                     ->where(function($q) use ($currentTimeString) {
                         $q->whereNull('end_time')
                           ->orWhereTime('end_time', '>=', $currentTimeString);
                     });
            } elseif ($filter == 'upcoming') {
                $this->whereDate('due_date', '>', $today)
                     ->whereDate('due_date', '<=', $endOfMonth);
            } elseif ($filter == 'overdue') {
                $this->where(function($q) use ($startOfMonth, $today, $currentTimeString) {
                    $q->where(function($q2) use ($startOfMonth, $today) {
                        $q2->whereDate('due_date', '<', $today)
                           ->whereDate('due_date', '>=', $startOfMonth);
                    });
                    
                    $q->orWhere(function($q2) use ($today, $currentTimeString) {
                        $q2->whereDate('due_date', $today)
                           ->whereNotNull('end_time')
                           ->whereTime('end_time', '<', $currentTimeString);
                    });
                });
            }
        }

        return $this;
    }
}
<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class CalendarAppointmentBuilder extends Builder
{

    public function paginateData($limit)
    {
        $this->latest();

        if ($limit === 'all') {
            return $this->query->get();
        }

        return $this->query->paginate($limit);
    }

    public function whereCalendarId($calendarId): static
    {
        $this->query->where('calendar_id', $calendarId);
        return $this;
    }

    public function whereDate($date): static
    {
        $this->query->whereDate('start_time', $date);
        return $this;
    }

    public function whereEmail($email): static
    {
        $this->query->where('email', 'LIKE', "%{$email}%");
        return $this;
    }

    public function wherePhone($phone): static
    {
        $this->query->where('phone', 'LIKE', "%{$phone}%");
        return $this;
    }

    public function search($term): static
    {
        $this->query->where(function ($q) use ($term) {
            $q->where('email', 'LIKE', "%{$term}%")
              ->orWhere('phone', 'LIKE', "%{$term}%");
        });
        return $this;
    }

    public function applyFilters(array $filters = []): static
    {
        if (!empty($filters['calendar_id'])) {
            $this->whereCalendarId($filters['calendar_id']);
        }

        if (!empty($filters['date'])) {
            $this->whereDate($filters['date']);
        }

        if (!empty($filters['email'])) {
            $this->whereEmail($filters['email']);
        }

        if (!empty($filters['phone'])) {
            $this->wherePhone($filters['phone']);
        }

        if (!empty($filters['q'])) {
            $this->search($filters['q']);
        }

        return $this;
    }

    
}
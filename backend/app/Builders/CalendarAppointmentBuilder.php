<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;
use Carbon\Carbon;
use DB;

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

    private function parseIds($value): array
    {
        return is_array($value) ? $value : explode(',', $value);
    }

    public function whereCalendarId($calendarIds): static
    {
        $ids = $this->parseIds($calendarIds);
        $this->query->whereIn('calendar_id', $ids);
        return $this;
    }

    public function whereTeamMemberId($teamMemberIds): static
    {
        $ids = $this->parseIds($teamMemberIds);
        $this->query->whereIn('team_member', $ids);
        return $this;
    }

    public function whereContactId($contactIds): static
    {
        $ids = $this->parseIds($contactIds);

        $this->query->where(function ($query) use ($ids) {
            // Match direct contact
            $query->whereIn('calendar_appointments.contact_id', $ids)
                // Match via pivot table
                ->orWhereExists(function ($subQuery) use ($ids) {
                    $subQuery->select(DB::raw(1))
                        ->from('appointment_contacts')
                        ->whereColumn('appointment_contacts.appointment_id', 'calendar_appointments.id')
                        ->whereIn('appointment_contacts.contact_id', $ids);
                });
        });

        return $this;
    }

    public function whereOpportunityId($opportunityIds): static
    {
        $ids = $this->parseIds($opportunityIds);
        $this->query->whereIn('opportunity_id', $ids);
        return $this;
    }

    public function whereDate($date): static
    {
        $this->query->whereDate('start_time', $date);
        return $this;
    }

    public function whereBetweenDates($startDate, $endDate): static
    {
        try {
            // User timezone (can be dynamic later)
            $userTimezone = getUserOrCompanyTimezone();

            // Convert UI dates (IST) → UTC
            $startUtc = Carbon::createFromFormat('m-d-Y', $startDate, $userTimezone)
                ->startOfDay()
                ->setTimezone('UTC');

            $endUtc = Carbon::createFromFormat('m-d-Y', $endDate, $userTimezone)
                ->endOfDay()
                ->setTimezone('UTC');

            $this->query->where(function ($q) use ($startUtc, $endUtc) {
                $q->whereBetween('start_time', [$startUtc, $endUtc])
                ->orWhereBetween('end_time', [$startUtc, $endUtc])
                ->orWhere(function ($q) use ($startUtc, $endUtc) {
                    $q->where('start_time', '<=', $startUtc)
                        ->where('end_time', '>=', $endUtc);
                });
            });

        } catch (\Exception $e) {
            return $this;
        }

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

        if (!empty($filters['team_member'])) {
            $this->whereTeamMemberId($filters['team_member']);
        }
        if (!empty($filters['opportunity_id'])) {
            $this->whereOpportunityId($filters['opportunity_id']);
        }

        if (!empty($filters['contact'])) {
            $this->whereContactId($filters['contact']);
        }
        
        if (!empty($filters['start_date']) && !empty($filters['end_date'])) {
            $this->whereBetweenDates($filters['start_date'], $filters['end_date']);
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
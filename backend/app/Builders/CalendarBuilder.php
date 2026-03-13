<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class CalendarBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }


    public function orderByLatestWithName($sort_by)
    {
        return $this->orderBy('name', $sort_by);
    }


    public function orderByLatestOnly()
    {
        // Just latest without alphabetical sorting
        return $this->latest();
    }
    public function whereName($name)
    {
        return $this->where(function ($query) use ($name) {
            $query->where('name', 'LIKE', '%' . $name . '%');
        });
    }

    public function whereStatus(string $status)
    {
        return $this->where('status', $status);
    }

    public function whereType(string $type)
    {
        return $this->where('type', $type);
    }

    public function whereTeamMemberName(string $name)
    {
        return $this->whereHas('teamMember', function ($q) use ($name) {
            $q->where('first_name', 'LIKE', "%{$name}%")
                ->orWhere('last_name', 'LIKE', "%{$name}%");
        });
    }
    public function whereTeamMember(string $type)
    {
        return $this->where('team_member_id', $type);
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('name')) {
            $this->whereName($filters->get('name'));
        }

        if ($filters->has('status') && $filters->get('status')) {
            $this->whereStatus($filters->get('status'));
        }

        if ($filters->has('type') && $filters->get('type')) {
            $this->whereType($filters->get('type'));
        }

        if ($filters->has('team_member_name') && $filters->get('team_member_name')) {
            $this->whereTeamMemberName($filters->get('team_member_name'));
        }
        if ($filters->has('team_member') && $filters->get('team_member')) {
            $this->whereTeamMember($filters->get('team_member'));
        }

        if ($filters->has('q') && $filters->get('q')) {
            $this->search($filters->get('q'));
        }
        if ($filters->has('custom_url') && $filters->get('custom_url')) {
            $this->whereCustomUrl($filters->get('custom_url'));
        }
        if ($filters->has('sort_by') && $filters->get('sort_by')) {
            $this->orderByLatestWithName($filters->get('sort_by', 'asc'));
        }

        if ($filters->has('is_active') && $filters->get('is_active') == 1) {
            $this->whereStatus('active');
        }

        return $this;
    }


    public function search(string $term)
    {
        return $this->where(function ($query) use ($term) {
            $query->where('name', 'LIKE', "%{$term}%");
        });
    }
    public function whereCustomUrl(string $term)
    {
        $normalizedTerm = strtolower(trim($term));

        // Replace spaces with both hyphen and space variants for flexibility
        $searchPatterns = [
            $normalizedTerm,
            str_replace(' ', '-', $normalizedTerm),
            str_replace('-', ' ', $normalizedTerm),
        ];
        return $this->where(function ($query) use ($searchPatterns) {
            foreach ($searchPatterns as $pattern) {
                $query->orWhereRaw('LOWER(custom_url) LIKE ?', ["%{$pattern}%"]);
            }
        });
    }
}
<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class OpportunityBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }

    public function whereContactName($contactName)
    {
        return $this->where(function ($query) use ($contactName) {
            $query->where('contact_name', 'LIKE', '%' . $contactName . '%');
        });
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('contact_name')) {
            $this->whereContactName($filters->get('contact_name'));
        }

        if ($filters->has('opportunity_value_min')) {
            $this->where('opportunity_value', '>=', $filters->get('opportunity_value_min'));
        }

        if ($filters->has('opportunity_value_max')) {
            $this->where('opportunity_value', '<=', $filters->get('opportunity_value_max'));
        }

        if ($filters->has('created_from')) {
            $this->whereDate('created_at', '>=', $filters->get('created_from'));
        }

        if ($filters->has('created_to')) {
            $this->whereDate('created_at', '<=', $filters->get('created_to'));
        }

        if ($filters->has('updated_from')) {
            $this->whereDate('updated_at', '>=', $filters->get('updated_from'));
        }

        if ($filters->has('updated_to')) {
            $this->whereDate('updated_at', '<=', $filters->get('updated_to'));
        }

        if ($filters->has('opportunity_won_from')) {
            $this->whereDate('won_at', '>=', $filters->get('opportunity_won_from'));
        }

        if ($filters->has('opportunity_won_to')) {
            $this->whereDate('won_at', '<=', $filters->get('opportunity_won_to'));
        }

        if ($filters->has('opportunity_lost_from')) {
            $this->whereDate('lost_at', '>=', $filters->get('opportunity_lost_from'));
        }

        if ($filters->has('opportunity_lost_to')) {
            $this->whereDate('lost_at', '<=', $filters->get('opportunity_lost_to'));
        }

        if ($filters->has('last_status_change_from')) {
            $this->whereDate('last_status_changed_at', '>=', $filters->get('last_status_change_from'));
        }

        if ($filters->has('last_status_change_to')) {
            $this->whereDate('last_status_changed_at', '<=', $filters->get('last_status_change_to'));
        }

        if ($filters->has('last_stage_change_from')) {
            $this->whereDate('last_stage_changed_at', '>=', $filters->get('last_stage_change_from'));
        }

        if ($filters->has('last_stage_change_to')) {
            $this->whereDate('last_stage_changed_at', '<=', $filters->get('last_stage_change_to'));
        }

        if ($filters->has('is_opportunity_converted')) {
            $this->where('is_opportunity_converted', $filters->get('is_opportunity_converted'));
        }

        return $this;
    }
}

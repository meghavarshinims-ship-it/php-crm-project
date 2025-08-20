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

    public function wherePipline($piplineId)
    {
        return $this->where('pipline_id', $piplineId);
    }

    public function whereContact($contactId)
    {
        return $this->where('contact_id', $contactId);
    }

    public function whereSource($source)
    {
        return $this->where(function ($query) use ($source) {
            $query->where('source', 'LIKE', '%' . $source . '%');
        });
    }

    public function whereIndustryType($industryTypeId)
    {
        return $this->where('industry_type_id', $industryTypeId);
    }

    public function whereIndustry($industryId)
    {
        return $this->where('industry_id', $industryId);
    }

    public function whereInterested($interestedId)
    {
        return $this->where('interested_id', $interestedId);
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

        if ($filters->has('pipline_id')) {
            $this->wherePipline($filters->get('pipline_id'));
        }

        if ($filters->has('contact_id')) {
            $this->wherePipline($filters->get('contact_id'));
        }

        if ($filters->has('source')) {
            $this->whereSource($filters->get('source'));
        }

        if ($filters->has('industry_type_id')) {
            $this->whereIndustryType($filters->get('industry_type_id'));
        }

        if ($filters->has('industry_id')) {
            $this->whereIndustry($filters->get('industry_id'));
        }

        if ($filters->has('interested_id')) {
            $this->whereInterested($filters->get('interested_id'));
        }

        if ($filters->has('priority')) {
            $this->wherePriority($filters->get('priority'));
        }

        return $this;
    }
}

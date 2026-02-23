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

    public function whereOpportunityName($opportunityName)
    {
        return $this->whereRaw(
            "MATCH(opportunity_name) AGAINST (? IN BOOLEAN MODE)",
            [$opportunityName . '*']
        );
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

    public function whereOpportunitySource($opportunitySource)
    {
        // If we receive an array of ids, filter by source_id
        if (is_array($opportunitySource)) {
            $ids = array_values(array_filter($opportunitySource, fn($v) => $v !== null && $v !== ''));
            if (empty($ids)) {
                return $this;
            }
            return $this->whereIn('source_id', $ids);
        }

        // Handle numeric string ids
        if (is_string($opportunitySource)) {
            $trimmed = trim($opportunitySource);
            if ($trimmed === '') {
                return $this;
            }
            if (ctype_digit($trimmed)) {
                return $this->whereIn('source_id', [$trimmed]);
            }

            // Handle comma-separated ids
            if (str_contains($trimmed, ',')) {
                $parts = array_values(array_filter(array_map('trim', explode(',', $trimmed)), fn($v) => $v !== ''));
                $allNumeric = !empty($parts) && array_reduce($parts, fn($carry, $v) => $carry && ctype_digit($v), true);
                if ($allNumeric) {
                    return $this->whereIn('source_id', $parts);
                }
            }
        }

        return $this->where(function ($query) use ($opportunitySource) {
            $query->where('opportunity_source', 'LIKE', '%' . $opportunitySource . '%');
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

        if ($filters->has('opportunity_name')) {
            $this->whereOpportunityName($filters->get('opportunity_name'));
        }

        if ($filters->has('opportunity_value')) {
            $this->where('opportunity_value', $filters->get('opportunity_value'));
        }

        if ($filters->has('created_at')) {
            $this->whereDate('created_at', $filters->get('created_at'));
        }

        if ($filters->has('updated_at')) {
            $this->whereDate('updated_at', '>=', $filters->get('updated_at'));
        }

        if ($filters->has('won_at')) {
            $this->whereDate('won_at', $filters->get('won_at'));
        }

        if ($filters->has('lost_at')) {
            $this->whereDate('lost_at', $filters->get('lost_at'));
        }

        if ($filters->has('last_status_changed_at')) {
            $this->whereDate('last_status_changed_at', $filters->get('last_status_changed_at'));
        }

        if ($filters->has('last_stage_changed_at')) {
            $this->whereDate('last_stage_changed_at', $filters->get('last_stage_changed_at'));
        }

        if ($filters->has('is_opportunity_converted')) {
            $this->where('is_opportunity_converted', $filters->get('is_opportunity_converted'));
        }

        if ($filters->has('pipline_id')) {
            $this->wherePipline($filters->get('pipline_id'));
        } elseif ($filters->has('pipeline_id')) {
            // Support alternate param naming from other endpoints/clients
            $this->wherePipline($filters->get('pipeline_id'));
        }

        if ($filters->has('owner_id')) {
            $this->where("owner_id", $filters->get('owner_id'));
        }

        if ($filters->has('followers_id')) {
            $followerIds = (array) $filters->get('followers_id');

            $this->whereHas('followers', function ($q) use ($followerIds) {
                $q->whereIn('follower_id', $followerIds);
            });
        }

        if ($filters->has('contact_id')) {
            $this->where("contact_id", $filters->get('contact_id'));
        }

        if ($filters->has('opportunity_status_id')) {
            $this->where("opportunity_status_id", $filters->get('opportunity_status_id'));
        }

        if ($filters->has('opportunity_source')) {
            $this->whereOpportunitySource($filters->get('opportunity_source'));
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

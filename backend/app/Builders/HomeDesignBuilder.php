<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class HomeDesignBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit === 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }

    public function whereName($name)
    {
        return $this->where(function ($query) use ($name) {
            $query->where('name', 'LIKE', '%' . $name . '%');
        });
    }

    public function whereDesignCode($designCode)
    {
        return $this->where(function ($query) use ($designCode) {
            $query->where('design_code', 'LIKE', '%' . $designCode . '%');
        });
    }

    public function whereStatus($statusId)
    {
        return $this->whereHas('status', function ($query) use ($statusId) {
            $query->where('id', $statusId);
        });
    }

    public function whereProductType($productType)
    {
        return $this->where('product_type', $productType);
    }

    public function whereHomeDesignStory($storyId)
    {
        return $this->where('home_design_story_id', $storyId);
    }

    public function whereMinBedrooms($minBedrooms)
    {
        return $this->where('number_of_bedrooms', '>=', $minBedrooms);
    }

    public function whereMaxBedrooms($maxBedrooms)
    {
        return $this->where('number_of_bedrooms', '<=', $maxBedrooms);
    }

    public function whereMinPrice($minPrice)
    {
        return $this->where('starting_price', '>=', $minPrice);
    }

    public function whereMaxPrice($maxPrice)
    {
        return $this->where('end_price', '<=', $maxPrice);
    }

    public function whereOrder($orderByField, $orderBy)
    {
        return $this->orderBy($orderByField, $orderBy);
    }

    // Filter by multiple communities
    public function whereCommunities($communityIds)
    {
        if (empty($communityIds)) {
            return $this;
        }

        if (!is_array($communityIds)) {
            $communityIds = [$communityIds];
        }

        return $this->whereHas('communities', function ($query) use ($communityIds) {
            $query->whereIn('communities.id', $communityIds);
        });
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('name')) {
            $this->whereName($filters->get('name'));
        }

        if ($filters->has('design_code')) {
            $this->whereDesignCode($filters->get('design_code'));
        }

        if ($filters->has('status_id')) {
            $this->whereStatus($filters->get('status_id'));
        }

        if ($filters->has('product_type')) {
            $this->whereProductType($filters->get('product_type'));
        }

        if ($filters->has('home_design_story_id')) {
            $this->whereHomeDesignStory($filters->get('home_design_story_id'));
        }

        if ($filters->has('min_bedrooms')) {
            $this->whereMinBedrooms($filters->get('min_bedrooms'));
        }

        if ($filters->has('max_bedrooms')) {
            $this->whereMaxBedrooms($filters->get('max_bedrooms'));
        }

        if ($filters->has('min_price')) {
            $this->whereMinPrice($filters->get('min_price'));
        }

        if ($filters->has('max_price')) {
            $this->whereMaxPrice($filters->get('max_price'));
        }

        if ($filters->has('communities')) {
            $this->whereCommunities($filters->get('communities'));
        }

        if ($filters->get('order_by_field')) {
            $orderBy = $filters->get('order_by') ?? 'desc';
            $this->whereOrder($filters->get('order_by_field'), $orderBy);
        }

        return $this;
    }
}

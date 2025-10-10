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
       if ($storyId) {
         $storyIds = explode(',', $storyId);
         return $this->whereIn('home_design_story_id', $storyIds);
        }

    }

      public function whereHomeDesignSeries($seriesId)
    {
       if ($seriesId) {
         $seriesId = explode(',', $seriesId);
         return $this->whereIn('home_design_series_id', $seriesId);
        }

    }

    public function whereMinBedrooms($bedIds)
    {

        if($bedIds){
        if (!is_array($bedIds)) {
            $bedIds = explode(',', $bedIds);
        }

        $this->where(function($q) use ($bedIds) {
            foreach ($bedIds as $bedId) {
                switch ($bedId) {
                    case 'l3':
                        $q->orWhere('number_of_bedrooms', '<', 3);
                        break;
                    case '3':
                    case '3.5':
                    case '4':
                    case '4.5':
                        $q->orWhere('number_of_bedrooms', '=', $bedId);
                        break;
                    case '5':
                        $q->orWhere('number_of_bedrooms', '>=', 5);
                        break;
                }
            }
        });
    }
    }

    public function whereMinBathrooms($bathIds)
    {

                if($bathIds){
                if (!is_array($bathIds)) {
                    $bathIds = explode(',', $bathIds);
                }

                $this->where(function($q) use ($bathIds) {
                    foreach ($bathIds as $bathId) {
                        switch ($bathId) {
                            case 'l3':
                                $q->orWhere('number_of_bathrooms', '<', 3);
                                break;
                            case '3':
                            case '3.5':
                            case '4':
                            case '4.5':
                                $q->orWhere('number_of_bathrooms', '=', $bathId);
                                break;
                            case '5':
                                $q->orWhere('number_of_bathrooms', '>=', 5);
                                break;
                        }
                    }
                });
            }
    }

public function whereMinSquareFeet($squareFeetIds)
{
    if ($squareFeetIds) {
        if (!is_array($squareFeetIds)) {
            $squareFeetIds = explode(',', $squareFeetIds);
        }

        $this->where(function($q) use ($squareFeetIds) {
            foreach ($squareFeetIds as $id) {
                switch ($id) {
                    case 'l3':
                        $q->orWhere('square_footage', '<', 3000);
                        break;
                    case '3000-3500':
                        $q->orWhereBetween('square_footage', [3000, 3500]);
                        break;
                    case '3500-4000':
                        $q->orWhereBetween('square_footage', [3500, 4000]);
                        break;
                    case '4000-4500':
                        $q->orWhereBetween('square_footage', [4000, 4500]);
                        break;
                    case '4500-5000':
                        $q->orWhereBetween('square_footage', [4500, 5000]);
                        break;
                    case '5000-5500':
                        $q->orWhereBetween('square_footage', [5000, 5500]);
                        break;
                    case '5500':
                        $q->orWhere('square_footage', '>=', 5500);
                        break;
                }
            }
        });
    }

    return $this;
}



    


   /* public function whereMaxBedrooms($maxBedrooms)
    {
        return $this->where('number_of_bedrooms', '<=', $maxBedrooms);
    }*/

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

        if ($filters->has('series')) {
            $this->whereHomeDesignSeries($filters->get('series'));
        }

         if ($filters->has('home_design_story_id')) {
            $this->whereHomeDesignStory($filters->get('home_design_story_id'));
        }

        if ($filters->has('beds')) {
            $this->whereMinBedrooms($filters->get('beds'));
        }

         if ($filters->has('baths')) {
            $this->whereMinBathrooms($filters->get('baths'));
        }

         if ($filters->has('square_feet')) {
            $this->whereMinSquareFeet($filters->get('square_feet'));
        }

        /*if ($filters->has('max_bedrooms')) {
            $this->whereMaxBedrooms($filters->get('max_bedrooms'));
        }*/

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

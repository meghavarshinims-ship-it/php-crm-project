<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class LotBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }

    public function whereLotNumber($term)
    {
        return $this->where(function ($q) use ($term) {
        $q->where('lot_number', 'LIKE', "%{$term}%")
          ->orWhereHas('homeDesign', function ($designQuery) use ($term) {
              $designQuery->where('name', 'LIKE', "%{$term}%");
          });
    });

    }

    public function whereSalesAgent($agentId)
    {
        return $this->where('sales_agent_id', $agentId);
    }

    public function whereCommunity($communityId)
    {
        return $this->where('community_id', $communityId);
    }

    public function whereLotNumberInCommunity($lotNumber, $communityId)
    {
        return $this->where('lot_number', $lotNumber)
                   ->where('community_id', $communityId);
    }
    
    public function whereLotStatus($lotStatusId)
    {
        return $this->where('lot_status_id', $lotStatusId);
    }

    // public function whereSalesStatus($salesStatus)
    // {
    //     return $this->where('sales_status', $salesStatus);
    // }

    public function wherePhase($phase)
    {
        return $this->where('phase', $phase);
    }

    public function whereHomeType($homeType)
    {
        if($homeType == 1){

              return $this->where('is_qmi', 1);

        } elseif($homeType == 2){
              return $this->where('is_model_home', 1);
        }
      
    }

    public function whereHomeDesign($homeDesignId)
    {
        return $this->where('home_design_id', $homeDesignId);
    }

    public function whereQmi($is_qmi)
    {
        return $this->where('is_qmi', $is_qmi);
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('lot_number')) {
            $this->whereLotNumber($filters->get('lot_number'));
        }

        if ($filters->has('community_id')) {
            $this->whereCommunity($filters->get('community_id'));
        }


        if ($filters->has('agent')) {
            $this->whereSalesAgent($filters->get('agent'));
        }

        if ($filters->has('home_type')) {
            $this->whereHomeType($filters->get('home_type'));
        }

    

        if ($filters->has('lot_status_id')) {
            $this->whereLotStatus($filters->get('lot_status_id'));
        }

        if ($filters->has('sales_status')) {
            $this->whereSalesStatus($filters->get('sales_status'));
        }

        if ($filters->has('phase')) {
            $this->wherePhase($filters->get('phase'));
        }

        if ($filters->has('home_design_id')) {
            $this->whereHomeDesign($filters->get('home_design_id'));
        }

        if ($filters->has('is_qmi')) {
            $this->whereQmi($filters->get('is_qmi'));
        }

        if ($filters->get('order_by_field')) {
            $orderBy = $filters->get('order_by') ?? 'desc';
            $this->orderBy($filters->get('order_by_field'), $orderBy);
        }

        return $this;
    }
}
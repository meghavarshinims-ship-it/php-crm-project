<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class ContactBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }

    public function whereSearch($search)
    {

    
      /*  return $this->where(function ($query) use ($search) {
            $query->where('first_name', 'LIKE', '' . $search . '%')
               ->orWhere('last_name', 'LIKE', '%' . $search . '%')
                ->orWhereRaw("CONCAT(first_name, ' ', last_name) LIKE ?", ["%{$search}%"])
                ->orWhere('phone_no', 'LIKE', '%' . $search . '%')
                ->orWhere('email', 'LIKE', '%' . $search . '%');
        });*/

         return $this->where(function ($query) use ($search) {

        
            $cleanSearch = preg_replace('/[^\p{L}\p{N}\s]/u', '', $search);

            if (mb_strlen($cleanSearch) >= 2) {
                $query->whereRaw(
                    "MATCH(first_name, last_name, email) AGAINST (? IN BOOLEAN MODE)",
                    [$cleanSearch . '*']
                );
            }

            $query->orWhere('first_name', 'LIKE', $search . '%')
                ->orWhere('last_name', 'LIKE', $search . '%')
                ->orWhere('email', 'LIKE', $search . '%');
            if (preg_match('/^[0-9+\-\s]+$/', $search)) {
                $query->orWhere('phone_no', 'LIKE', $search . '%');
            }
        });


    }

    public function whereSearchName($search)
    {
        return $this->where(function ($query) use ($search) {
            $query->where('full_name', 'LIKE', '%' . $search . '%');
        })->limit(10);
    }

    public function whereOrder($orderByField, $orderBy)
    {
        return $this->orderBy($orderByField, $orderBy);
    }

    public function whereSellThrough($sellThrough)
    {
        $this->where('sell_through', $sellThrough);
    }

    public function whereLeaseThrough($leaseThrough)
    {
        $this->where('lease_through', $leaseThrough);
    }

    public function wherePriorities($priorites)
    {
        $this->whereIn('priority', explode(',', $priorites));
    }

    public function whereRealtor($realtorId)
    {
        return $this->whereHas('realtorInfo', function ($query) use ($realtorId) {
            $query->where('realtor_id', $realtorId);
        });
    }

    public function whereFirstName($firstName)
    {
        $this->where('first_name', 'LIKE', '%' . $firstName . '%');
    }

    public function whereLastName($lastName)
    {
        $this->where('last_name', 'LIKE', '%' . $lastName . '%');
    }

    public function whereEmail($email)
    {
        $this->where('email', 'LIKE', '%' . $email . '%');
    }

    public function wherePhoneNo($phoneNo)
    {
        $this->where('phone_no', 'LIKE', '%' . $phoneNo . '%');
    }

    // ✅ New: Filter by tag(s)
    public function whereTags($tags)
    {
        $tagIds = is_array($tags) ? $tags : explode(',', $tags);

        return $this->whereHas('tags', function ($query) use ($tagIds) {
            $query->whereIn('tags.id', $tagIds);
        });
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);
        if ($filters->has('search')) {
            $this->whereSearch($filters->get('search'));
        }

        if ($filters->has('name')) {
            $this->whereSearchName($filters->get('name'));
        }
        

        if ($filters->get('order_by_field')) {
            $orderBy = $filters->get('order_by') ?? 'desc';
            $this->whereOrder($filters->get('order_by_field'), $orderBy);
        } else {
             $this->whereOrder('id', 'desc');
        }

        if ($filters->has('sell_through')) {
            $this->whereSellThrough($filters->get('sell_through'));
        }

        if ($filters->has('lease_through')) {
            $this->whereLeaseThrough($filters->get('lease_through'));
        }

        if ($filters->get('priorites')) {
            $this->wherePriorities($filters->get('priorites'));
        }

        if ($filters->get('realtor')) {
            $this->whereRealtor($filters->get('realtor'));
        }

        if ($filters->get('first_name')) {
            $this->whereFirstName($filters->get('first_name'));
        }

        if ($filters->get('last_name')) {
            $this->whereLastName($filters->get('last_name'));
        }

        if ($filters->get('email')) {
            $this->whereEmail($filters->get('email'));
        }

        if ($filters->get('phone_no')) {
            $this->wherePhoneNo($filters->get('phone_no'));
        }

        if ($filters->get('tags')) {
            $this->whereTags($filters->get('tags'));
        }
        return $this;
    }
}
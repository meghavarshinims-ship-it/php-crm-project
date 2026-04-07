<?php

namespace App\Builders;
use DB;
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
        $search = trim($search);

        if ($search === '') {
            return $this;
        }

        return $this->where(function ($query) use ($search) {
            $searchLength = mb_strlen($search);
            $hasSpecialChars = $this->hasSpecialCharacters($search);
            
            // Strategy 1: FULLTEXT for 3+ characters (FASTEST - uses fulltext index)
            // Skip FULLTEXT if search has email special chars (@, ., +, -)
            if ($searchLength >= 3 && !$this->isNumericSearch($search) && !$hasSpecialChars) {
                $query->whereRaw(
                    "MATCH(first_name, last_name, email) AGAINST (? IN BOOLEAN MODE)",
                    [$this->prepareFulltextSearch($search)]
                );
                 return;
            }
            
            // Strategy 2: Email search (for searches with @ or special chars)
            if ($this->isEmailSearch($search)) {
                $query->orWhere('email', 'LIKE', $search . '%')
                    ->orWhere('email', 'LIKE', '%' . $search . '%');
            }
            // Strategy 3: Name prefix match (uses prefix indexes)
            elseif ($searchLength < 10 && !$hasSpecialChars) {
                $query->orWhere('first_name', 'LIKE', $search . '%')
                    ->orWhere('last_name', 'LIKE', $search . '%');
            }
            // Strategy 4: General LIKE search for special characters
            elseif ($hasSpecialChars) {
                $query->orWhere('first_name', 'LIKE', '%' . $search . '%')
                    ->orWhere('last_name', 'LIKE', '%' . $search . '%')
                    ->orWhere('email', 'LIKE', '%' . $search . '%')
                    ->orWhere('phone_no', 'LIKE', '%' . $search . '%');
            }

            // Strategy 5: Phone number search (indexed, numeric only)
            if ($this->isNumericSearch($search)) {
                $cleanPhone = preg_replace('/[^0-9]/', '', $search);
                if (strlen($cleanPhone) >= 2) {
                    $query->orWhere('phone_no', 'LIKE', '%' . $cleanPhone . '%')
                          ->orWhere('phone_no', 'LIKE', '%' . $search . '%');
                }
            }
        });
    }
     public function orderByLatestWithName($sort_by)
    {
        return $this->orderBy('first_name', $sort_by);
    } 
    
    
    public function orderByLatestOnly()
    {
        // Just latest without alphabetical sorting
        return $this->latest();
    }
    private function hasSpecialCharacters($search)
    {
        // Check for email and other special characters
        return preg_match('/[@.+\-_]/', $search);
    }
    private function isEmailSearch($search)
    {
        // Only treat as email search if it actually looks like an email
        return strpos($search, '@') !== false ||
               filter_var($search, FILTER_VALIDATE_EMAIL) !== false;
    }

    /**
     * Check if search is numeric (phone number)
     */
    

    /**
     * Prepare fulltext search query with wildcards
     * Only called when search doesn't have special chars
     */
    private function prepareFulltextSearch($search)
    {
        // Remove any potential special characters just in case
        $search = preg_replace('/[^\p{L}\p{N}\s]/u', ' ', $search);
        
        // Split into words and add wildcard to each
        $words = array_filter(explode(' ', $search));
        $terms = array_map(function($word) {
            // Escape and prepare for boolean mode
            $word = trim($word);
            return strlen($word) >= 2 ? '+' . $word . '*' : '';
        }, $words);
        
        return implode(' ', array_filter($terms));
    }
    

    /**
     * Check if search is numeric (phone number)
     */
    private function isNumericSearch($search)
    {
        $cleanSearch = str_replace(['+', '-', '(', ')', ' '], '', $search);
        return ctype_digit($cleanSearch) && strlen($cleanSearch) >= 2;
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
        // Optimization: Use prefix search to utilize B-Tree index
        $this->where('first_name', 'LIKE', $firstName . '%');
    }

    public function whereLastName($lastName)
    {
        // Optimization: Use prefix search to utilize B-Tree index
        $this->where('last_name', 'LIKE', $lastName . '%');
    }

    public function whereEmail($email)
    {
        // Optimization: Use prefix search to utilize B-Tree index
        $this->where('email', 'LIKE', $email . '%');
    }

    public function wherePhoneNo($phoneNo)
    {
        // Optimization: Remove non-numeric chars and allow partial match
        $cleanPhone = preg_replace('/[^0-9]/', '', $phoneNo);
        if (!empty($cleanPhone)) {
             $this->where('phone_no', 'LIKE', '%' . $cleanPhone . '%')
                  ->orWhere('phone_no', 'LIKE', '%' . $phoneNo . '%');
        }
    }

    // ✅ New: Filter by tag(s)
    public function whereTags($tags)
    {
        $tagIds = is_array($tags) ? $tags : explode(',', $tags);

        return $this->whereIn('contacts.id', function ($query) use ($tagIds) {
            $query->select('contact_id')
                  ->from('contact_tag')
                  ->whereIn('tag_id', $tagIds)
                  ->whereNull('deleted_at');
        });
    }

    public function whereOwner($owner)
    {
        return $this->whereHas('agent', function ($query) use ($owner) {
            $query->where('first_name', 'LIKE', '%' . $owner . '%')
                  ->orWhere('last_name', 'LIKE', '%' . $owner . '%')
                  ->orWhereRaw("CONCAT(first_name, ' ', last_name) LIKE ?", ['%' . $owner . '%']);
        });
    }

    /**
     * Apply all filters with optimization
     */
    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        // Apply search first for best index usage
        if ($filters->has('search')) {
            $this->whereSearch($filters->get('search'));
        }

        if ($filters->has('name')) {
            $this->whereSearchName($filters->get('name'));
        }
          if ($filters->has('sort_by') && $filters->get('sort_by')) {
            $this->orderByLatestWithName($filters->get('sort_by','asc'));
        }

        // if ($filters->get('order_by_field')) {
        //     $orderBy = $filters->get('order_by') ?? 'desc';
        //     $this->whereOrder($filters->get('order_by_field'), $orderBy);
        // } else {
        //      $this->whereOrder('id', 'desc');
        // }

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
        
        if ($filters->get('owner')) {
            $this->whereOwner($filters->get('owner'));
        }
        return $this;
    }
    
}

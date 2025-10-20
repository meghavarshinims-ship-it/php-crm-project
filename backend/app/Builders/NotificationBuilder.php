<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class NotificationBuilder extends Builder
{
    /**
     * Apply pagination or return all data.
     */
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit === 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }

    /**
     * Filter by title.
     */
    public function whereTitle(string $title)
    {
        return $this->where('title', 'LIKE', "%{$title}%");
    }

    /**
     * Filter by type (email, in_app, sms, etc.).
     */
    public function whereType(string $type)
    {
        return $this->where('type', $type);
    }

    /**
     * Filter by assigned user ID.
     */
    public function whereAssignedTo($userId)
    {
        return $this->where('assigned_to_user_id', $userId);
    }

    /**
     * Filter by creator.
     */
    public function whereCreatedBy($userId)
    {
        return $this->where('created_by_user_id', $userId);
    }

    /**
     * Filter by read status.
     */
    public function whereReadStatus(bool $isRead)
    {
        return $this->where('is_read', $isRead);
    }

    /**
     * Filter by active flag.
     */
    public function whereActive(bool $isActive = true)
    {
        return $this->where('is_active', $isActive);
    }

    /**
     * Global search — title or description.
     */
    public function search(string $term)
    {
        return $this->where(function ($query) use ($term) {
            $query->where('title', 'LIKE', "%{$term}%")
                  ->orWhere('description', 'LIKE', "%{$term}%");
        });
    }

    /**
     * Apply filters from request input or array.
     */
    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('title') && $filters->get('title')) {
            $this->whereTitle($filters->get('title'));
        }

        if ($filters->has('type') && $filters->get('type')) {
            $this->whereType($filters->get('type'));
        }

        if ($filters->has('assigned_to_user_id') && $filters->get('assigned_to_user_id')) {
            $this->whereAssignedTo($filters->get('assigned_to_user_id'));
        }

        if ($filters->has('created_by_user_id') && $filters->get('created_by_user_id')) {
            $this->whereCreatedBy($filters->get('created_by_user_id'));
        }

        if ($filters->has('is_read') && $filters->get('is_read') !== null) {
            $this->whereReadStatus((bool) $filters->get('is_read'));
        }

        if ($filters->has('is_active') && $filters->get('is_active') !== null) {
            $this->whereActive((bool) $filters->get('is_active'));
        }

        if ($filters->has('q') && $filters->get('q')) {
            $this->search($filters->get('q'));
        }

        return $this;
    }
}

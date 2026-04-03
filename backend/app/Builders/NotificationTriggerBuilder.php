<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class NotificationTriggerBuilder extends Builder
{
    /**
     * Apply filters from request input or array.
     */
    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('notification_title') && $filters->get('notification_title')) {
            $this->where('notification_title', 'LIKE', "%{$filters->get('notification_title')}%");
        }
        if ($filters->has('column_name') && $filters->get('column_name')) {
            $this->where('column_name', 'LIKE', "%{$filters->get('column_name')}%");
        }

        if ($filters->has('sent_type') && $filters->get('sent_type')) {
            $this->where('sent_type', $filters->get('sent_type'));
        }

        if ($filters->has('employee_id') && $filters->get('employee_id')) {
            $this->where('employee_id', $filters->get('employee_id'));
        }

        if ($filters->has('recursive') && $filters->get('recursive') !== null) {
            $this->where('recursive', (bool) $filters->get('recursive'));
        }

        if ($filters->has('record_status') && $filters->get('record_status') !== null) {
            $this->where('record_status', $filters->get('record_status'));
        }

        if ($filters->has('q') && $filters->get('q')) {
            $this->search($filters->get('q'));
        }

        return $this;
    }

    /**
     * Global search — title or column_name.
     */
    public function search(string $term)
    {
        return $this->where(function ($query) use ($term) {
            $query->where('notification_title', 'LIKE', "%{$term}%")
                ->orWhere('notification_description', 'LIKE', "%{$term}%")
                ->orWhere('column_name', 'LIKE', "%{$term}%");
        });
    }
}

<?php

namespace App\Traits;

use App\Models\Tenant\Contact;
use Illuminate\Support\Arr;
use OwenIt\Auditing\Auditable;

trait AuditableTrait
{
    use Auditable;

    public function transformAudit(array $data): array
    {
        if (class_basename($this) == class_basename(Contact::class)) {
            $checkContactId = $this->id;
        } else {
            $checkContactId = $this->contact_id ?? $this->loggable_id;
        }

        Arr::set($data, 'contact_id',  $checkContactId);

        // Filter out ignored fields to prevent empty audits
        $ignoreFields = [
            'created_by', 'created_ip', 'created_at',
            'updated_by', 'updated_ip', 'updated_at',
            'deleted_by', 'deleted_ip', 'deleted_at',
            'record_status', 'last_stage_changed_at',
            'order', 'phone_number_country_code', 'home_phone_number_country_code',
            'latitude', 'longitude', 'geo_status', 'agent_assign_date'
        ];

        if (isset($data['old_values'])) {
            $data['old_values'] = array_diff_key($data['old_values'], array_flip($ignoreFields));
        }

        if (isset($data['new_values'])) {
            $data['new_values'] = array_diff_key($data['new_values'], array_flip($ignoreFields));
        }

        // Functional check to filter out pseudo-changes (null vs 0, null vs "", etc.)
        if (isset($data['new_values']) && isset($data['old_values'])) {
            foreach ($data['new_values'] as $key => $newValue) {
                $oldValue = $data['old_values'][$key] ?? null;
                if ($oldValue == $newValue || (is_null($oldValue) && ($newValue === 0 || $newValue === "0" || $newValue === ""))) {
                    unset($data['new_values'][$key], $data['old_values'][$key]);
                }
            }
        }

        return $data;
    }
}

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

        return $data;
    }
}

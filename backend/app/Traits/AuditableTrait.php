<?php

namespace App\Traits;

use Illuminate\Support\Arr;
use OwenIt\Auditing\Auditable;

trait AuditableTrait
{
    use Auditable;

    public function transformAudit(array $data): array
    {
        $checkContactId = $this->contact_id ?? $this->loggable_id;

        Arr::set($data, 'contact_id',  $checkContactId);

        return $data;
    }
}

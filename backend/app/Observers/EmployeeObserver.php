<?php

namespace App\Observers;

use App\Models\Tenant\Employee;
use App\Models\Tenant\SystemCount;

class EmployeeObserver
{
    /**
     * Handle the Employee "created" event.
     */
    public function created(Employee $employee): void
    {
        SystemCount::incrementCount('employee');
    }

    /**
     * Handle the Employee "deleted" event.
     */
    public function deleted(Employee $employee): void
    {
        SystemCount::decrementCount('employee');
    }

    /**
     * Handle the Employee "restored" event.
     */
    public function restored(Employee $employee): void
    {
        SystemCount::incrementCount('employee');
    }

    /**
     * Handle the Employee "force deleted" event.
     */
    public function forceDeleted(Employee $employee): void
    {
        if (!$employee->deleted_at) {
            SystemCount::decrementCount('employee');
        }
    }
}

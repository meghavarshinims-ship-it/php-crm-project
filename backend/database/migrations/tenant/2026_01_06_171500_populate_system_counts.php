<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Employee;
use App\Models\Tenant\Opportunity;
use App\Models\Tenant\SystemCount;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // We use the models to ensure we respect their connection settings and scopes
        // Ensure SystemCount is cleared or updated
        
        try {
            // Recalculate Contact count
            $contactCount = Contact::withTrashed()->count(); // Includes soft deletes? 
            // Usually counts often exclude soft deletes for "active" counts, 
            // but the Observers decrement on delete/forceDelete which implies we track "active" records.
            // Let's check the Observer logic:
            // deleted() event fires on soft-delete. It decrements.
            // So we only want to count non-deleted records.
            $contactCount = Contact::count(); 

            SystemCount::syncCount('contact', $contactCount);

            // Recalculate Employee count
            $employeeCount = Employee::count();
            SystemCount::syncCount('employee', $employeeCount);

            // Recalculate Opportunity count
            $opportunityCount = Opportunity::count();
            SystemCount::syncCount('opportunity', $opportunityCount);
            
        } catch (\Exception $e) {
            // Log error or fail silently if tables don't exist yet (unlikely in this order)
            \Log::error('Failed to populate system counts: ' . $e->getMessage());
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // No strict need to truncate on down, but we can if we want partial rollback
        SystemCount::whereIn('type', ['contact', 'employee', 'opportunity'])->update(['count' => 0]);
    }
};

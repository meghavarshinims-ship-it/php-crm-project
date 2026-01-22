<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
{
    // Drop record_status safely
    if (Schema::hasColumn('email_marketing', 'record_status')) {
        Schema::table('email_marketing', function (Blueprint $table) {
<<<<<<< HEAD
            // Drop record_status column
            if (Schema::hasColumn('email_marketing', 'record_status')) {
                $table->dropColumn('record_status');
            }

            // Replace timestamps with audit columns
            if (Schema::hasColumn('email_marketing', 'created_at', 'deleted_at')) {
                $table->dropColumn(['created_at', 'updated_at', 'deleted_at']);
            }

            // Add audit columns if they don't exist
            if (!Schema::hasColumn('email_marketing', 'created_by')) {
                $table->defaultAuditColumns();
            }
=======
            $table->dropColumn('record_status');
>>>>>>> a984d6c0699d4407846f3fdc9090c866aafc428d
        });
    }

    // Drop created_at safely
    if (Schema::hasColumn('email_marketing', 'created_at')) {
        Schema::table('email_marketing', function (Blueprint $table) {
            $table->dropColumn('created_at');
        });
    }

    // Drop updated_at safely
    if (Schema::hasColumn('email_marketing', 'updated_at')) {
        Schema::table('email_marketing', function (Blueprint $table) {
            $table->dropColumn('updated_at');
        });
    }

    // Drop deleted_at safely
    if (Schema::hasColumn('email_marketing', 'deleted_at')) {
        Schema::table('email_marketing', function (Blueprint $table) {
            $table->dropColumn('deleted_at');
        });
    }

    // Add audit columns
    if (!Schema::hasColumn('email_marketing', 'created_by')) {
        Schema::table('email_marketing', function (Blueprint $table) {
            $table->defaultAuditColumns();
        });
    }
}

    public function down(): void
    {
        Schema::table('email_marketing', function (Blueprint $table) {
            // Restore record_status column
            $table->tinyInteger('record_status')->default(1)->index();

            // Reverse: drop audit columns and restore timestamps
            if (Schema::hasColumn('email_marketing', 'created_by')) {
                $table->dropColumn(['created_by', 'updated_by', 'created_at', 'updated_at']);
            }

            $table->timestamps();
        });
    }
};

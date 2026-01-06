<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up()
{
    Schema::connection('tenant')->table('contacts', function (Blueprint $table) {

        // 🔒 Safely drop old indexes by NAME (not column)
        $indexes = DB::connection('tenant')
            ->select("SHOW INDEX FROM contacts");

        $indexNames = collect($indexes)->pluck('Key_name')->unique();

        foreach ([
            'contacts_last_name_index',
            'contacts_email_index',
            'contacts_phone_no_index',
            'contacts_full_name_index',
        ] as $index) {
            if ($indexNames->contains($index)) {
                $table->dropIndex($index);
            }
        }

        // ✅ Composite indexes (highly optimized)
        $table->index(['record_status', 'agent_id', 'id'], 'idx_record_agent_id');
        $table->index(['record_status', 'id'], 'idx_record_id');
        $table->index(['record_status', 'created_at'], 'idx_record_created');
        $table->index(['record_status', 'last_contacted_at'], 'idx_record_contacted');

        // ✅ Prefix indexes (fast LIKE search)
        $table->index(DB::raw('first_name'), 'idx_first_name_prefix');
        $table->index(DB::raw('last_name'), 'idx_last_name_prefix');
        $table->index(DB::raw('email'), 'idx_email_prefix');
        $table->index(DB::raw('phone_no'), 'idx_phone_prefix');
    });

    // ✅ FULLTEXT index (only once)
    DB::connection('tenant')->statement(
        'ALTER TABLE contacts ADD FULLTEXT INDEX idx_fulltext_search (first_name, last_name, email)'
    );
}

    public function down()
    {
        Schema::connection('tenant')->table('contacts', function (Blueprint $table) {
            $table->dropIndex('idx_record_agent_id');
            $table->dropIndex('idx_record_id');
            $table->dropIndex('idx_record_created');
            $table->dropIndex('idx_record_contacted');
            $table->dropIndex('idx_first_name_prefix');
            $table->dropIndex('idx_last_name_prefix');
            $table->dropIndex('idx_email_prefix');
            $table->dropIndex('idx_phone_prefix');
        });
        
        DB::connection('tenant')->statement(
            'ALTER TABLE contacts DROP INDEX idx_fulltext_search'
        );
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Optimize roles table for roles_list endpoint
        // Query: select id, name, is_protected from roles where slug != 'super_admin' order by name
        // We add a covering index starting with 'name' (for sorting) and including 'slug' and 'is_protected' (for filtering and selection)
        
        $this->addIndexIfNotExists('roles', ['name', 'slug', 'is_protected'], 'roles_name_slug_is_protected_index');

        // Optional: If the simple 'name' index exists (from previous suggestions), we can drop it as this new index covers it.
        $this->dropIndexIfExists('roles', 'roles_name_index');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $this->dropIndexIfExists('roles', 'roles_name_slug_is_protected_index');
        
        // Restore simple name index if we want to be strict, but usually not critical for rollback to exact previous state 
        // if that state was "maybe exists". We'll just leave it dropped or re-add it if strictly needed.
        // For now, let's just clean up our new index.
    }

    protected function addIndexIfNotExists($table, $columns, $indexName)
    {
        $indexes = collect(\DB::select("SHOW INDEXES FROM {$table}"))->pluck('Key_name')->all();

        if (!in_array($indexName, $indexes)) {
            Schema::table($table, function (Blueprint $table) use ($columns, $indexName) {
                $table->index($columns, $indexName);
            });
        }
    }

    protected function dropIndexIfExists($table, $indexName)
    {
        $indexes = collect(\DB::select("SHOW INDEXES FROM {$table}"))->pluck('Key_name')->all();

        if (in_array($indexName, $indexes)) {
            Schema::table($table, function (Blueprint $table) use ($indexName) {
                $table->dropIndex($indexName);
            });
        }
    }
};

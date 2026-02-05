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
        $this->addIndexIfNotExists('employees', 'first_name', 'employees_first_name_index');
        $this->addIndexIfNotExists('employees', 'last_name', 'employees_last_name_index');
        $this->addIndexIfNotExists('employees', 'city_id', 'employees_city_id_index');
        $this->addIndexIfNotExists('employees', 'is_active', 'employees_is_active_index');

        $this->addIndexIfNotExists('roles', 'name', 'roles_name_index');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $this->dropIndexIfExists('employees', 'employees_first_name_index');
        $this->dropIndexIfExists('employees', 'employees_last_name_index');
        $this->dropIndexIfExists('employees', 'employees_city_id_index');
        $this->dropIndexIfExists('employees', 'employees_is_active_index');

        $this->dropIndexIfExists('roles', 'roles_name_index');
    }

    protected function addIndexIfNotExists($table, $column, $indexName)
    {
        $indexes = collect(\DB::select("SHOW INDEXES FROM {$table}"))->pluck('Key_name')->all();

        if (!in_array($indexName, $indexes)) {
            Schema::table($table, function (Blueprint $table) use ($column, $indexName) {
                $table->index($column, $indexName);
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

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

return new class extends Migration
{
    public function up(): void
    {
        try {
            Schema::table('opportunities', function (Blueprint $table) {

                $indexes = [
                    'created_at' => 'idx_opportunities_created_at',
                    'won_at' => 'idx_opportunities_won_at',
                    'lost_at' => 'idx_opportunities_lost_at',
                    'last_status_changed_at' => 'idx_opportunities_last_status_changed',
                    'last_stage_changed_at' => 'idx_opportunities_last_stage_changed',
                    'is_opportunity_converted' => 'idx_opportunities_converted',
                ];

                foreach ($indexes as $column => $indexName) {
                    if (!$this->indexExists('opportunities', $indexName)) {
                        $table->index($column, $indexName);
                    }
                }
            });

            // FULLTEXT index
            if (!$this->indexExists('opportunities', 'ft_opportunity_search')) {
                DB::statement("
                    ALTER TABLE opportunities
                    ADD FULLTEXT INDEX ft_opportunity_search (
                        opportunity_name,
                        source,
                        opportunity_source,
                        business_name
                    )
                ");
            }

        } catch (\Throwable $e) {
            Log::error('Opportunity index migration failed', [
                'error' => $e->getMessage()
            ]);
        }
    }

    public function down(): void
    {
        try {
            Schema::table('opportunities', function (Blueprint $table) {

                $indexes = [
                    'idx_opportunities_created_at',
                    'idx_opportunities_won_at',
                    'idx_opportunities_lost_at',
                    'idx_opportunities_last_status_changed',
                    'idx_opportunities_last_stage_changed',
                    'idx_opportunities_converted',
                ];

                foreach ($indexes as $index) {
                    if ($this->indexExists('opportunities', $index)) {
                        $table->dropIndex($index);
                    }
                }
            });

            if ($this->indexExists('opportunities', 'ft_opportunity_search')) {
                DB::statement("
                    ALTER TABLE opportunities
                    DROP INDEX ft_opportunity_search
                ");
            }

        } catch (\Throwable $e) {
            Log::error('Rollback opportunity indexes failed', [
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * ✅ PRIVATE helper (SAFE for tenant migrations)
     */
    private function indexExists(string $table, string $index): bool
    {
        $result = DB::select("
            SELECT COUNT(*) AS count
            FROM information_schema.statistics
            WHERE table_schema = DATABASE()
              AND table_name = ?
              AND index_name = ?
        ", [$table, $index]);

        return ($result[0]->count ?? 0) > 0;
    }
};

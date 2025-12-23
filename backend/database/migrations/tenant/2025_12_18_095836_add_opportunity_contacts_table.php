<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // DB::beginTransaction();

        try {
            // 1️⃣ Create pivot table if not exists
            if (!Schema::hasTable('opportunity_additional_contacts')) {
                Schema::create('opportunity_additional_contacts', function (Blueprint $table) {
                    $table->id();
                    $table->unsignedBigInteger('opportunity_id');
                    $table->unsignedBigInteger('additional_contact_id');
                    $table->timestamps();

                    $table->foreign('opportunity_id')
                        ->references('id')
                        ->on('opportunities')
                        ->onDelete('cascade');

                    $table->foreign('additional_contact_id')
                        ->references('id')
                        ->on('contacts')
                        ->onDelete('cascade');

                    $table->unique(
                        ['opportunity_id', 'additional_contact_id'],
                        'opp_additional_contacts_unique'
                    );
                });
            }

            // 2️⃣ Add columns safely
            Schema::table('opportunities', function (Blueprint $table) {
                if (!Schema::hasColumn('opportunities', 'expected_closing_date')) {
                    $table->date('expected_closing_date')
                        ->nullable()
                        ->after('lost_at');
                }

                if (!Schema::hasColumn('opportunities', 'estimated_move_in')) {
                    $table->date('estimated_move_in')
                        ->nullable()
                        ->after('expected_closing_date');
                }
            });

            // DB::commit();
        } catch (\Throwable $e) {
            // DB::rollBack();

            Log::error('Migration failed: opportunity_additional_contacts', [
                'error' => $e->getMessage(),
            ]);

            throw $e; // 🔥 IMPORTANT: Fail migration visibly
        }
    }


    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // DB::beginTransaction();

        try {
            Schema::dropIfExists('opportunity_additional_contacts');

            // DB::commit();
        } catch (\Throwable $e) {
            // DB::rollBack();

            Log::error('Rollback failed: opportunity_additional_contacts', [
                'error' => $e->getMessage(),
            ]);

            throw $e;
        }
    }
};

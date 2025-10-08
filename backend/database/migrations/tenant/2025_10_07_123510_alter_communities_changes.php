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
          Schema::table('communities', function (Blueprint $table) {
            // Safely drop foreign key if it exists
            $foreignKey = 'communities_product_type_category_id_foreign';
            $tableName = 'communities';
            
            $hasForeign = DB::select(
                "SELECT CONSTRAINT_NAME 
                 FROM information_schema.TABLE_CONSTRAINTS 
                 WHERE TABLE_SCHEMA = DATABASE() 
                 AND TABLE_NAME = ? 
                 AND CONSTRAINT_TYPE = 'FOREIGN KEY' 
                 AND CONSTRAINT_NAME = ?",
                 [$tableName, $foreignKey]
            );

            if (!empty($hasForeign)) {
                $table->dropForeign($foreignKey);
            }

            // Change product_type_category_id to varchar nullable
            $table->string('product_type_category_id')->nullable()->change();

            // Drop old status column if exists
            if (Schema::hasColumn('communities', 'status')) {
                $table->dropColumn('status_c');
            }

            // Add new status column after marketing_name
            $table->integer('status_c')->nullable()->after('marketing_name');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
         Schema::table('communities', function (Blueprint $table) {
            // Revert product_type_category_id back to bigint (adjust as needed)
            $table->bigInteger('product_type_category_id')->nullable(false)->change();

            // Drop status column
            $table->dropColumn('status');

            // Optionally recreate the foreign key
            $table->foreign('product_type_category_id')
                  ->references('id')
                  ->on('product_type_categories');
        });
    }
};

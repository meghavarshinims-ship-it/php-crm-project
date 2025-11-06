<?php
 
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
 
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('email_sequences_steps', function (Blueprint $table) {
            // Drop foreign key only if it exists
            $foreignKeys = DB::select("
                SELECT CONSTRAINT_NAME 
                FROM information_schema.KEY_COLUMN_USAGE 
                WHERE TABLE_NAME = 'email_sequences_steps' 
                AND CONSTRAINT_SCHEMA = DATABASE()
                AND COLUMN_NAME = 'template_id'
                AND REFERENCED_TABLE_NAME IS NOT NULL
            ");
 
            if (!empty($foreignKeys)) {
                foreach ($foreignKeys as $fk) {
                    $constraint = $fk->CONSTRAINT_NAME;
                    DB::statement("ALTER TABLE email_sequences_steps DROP FOREIGN KEY `$constraint`");
                }
            }
 
            // Add the new foreign key
            $table->foreign('template_id')
                ->references('id')
                ->on('email_templates')
                ->onDelete('set null')
                ->onUpdate('cascade');
        });
    }
 
    public function down(): void
    {
        Schema::table('email_sequences_steps', function (Blueprint $table) {
            // Drop new foreign key if it exists
            $foreignKeys = DB::select("
                SELECT CONSTRAINT_NAME 
                FROM information_schema.KEY_COLUMN_USAGE 
                WHERE TABLE_NAME = 'email_sequences_steps' 
                AND CONSTRAINT_SCHEMA = DATABASE()
                AND COLUMN_NAME = 'template_id'
                AND REFERENCED_TABLE_NAME IS NOT NULL
            ");
 
            if (!empty($foreignKeys)) {
                foreach ($foreignKeys as $fk) {
                    $constraint = $fk->CONSTRAINT_NAME;
                    DB::statement("ALTER TABLE email_sequences_steps DROP FOREIGN KEY `$constraint`");
                }
            }
 
            // Restore the old one if needed
            $table->foreign('template_id')
                ->references('id')
                ->on('email_templates_sequences')
                ->onDelete('set null')
                ->onUpdate('cascade');
        });
    }
};
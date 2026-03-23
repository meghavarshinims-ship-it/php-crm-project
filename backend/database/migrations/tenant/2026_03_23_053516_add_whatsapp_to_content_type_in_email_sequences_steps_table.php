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
        \Illuminate\Support\Facades\DB::statement("ALTER TABLE email_sequences_steps MODIFY COLUMN content_type ENUM('SMS', 'Email', 'LinkedIn Connect', 'LinkedIn Message', '(Manual) Task', '(Manual) Phone call', 'Whatsapp') COMMENT 'SMS, Email, LinkedIn, etc.'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        \Illuminate\Support\Facades\DB::statement("ALTER TABLE email_sequences_steps MODIFY COLUMN content_type ENUM('SMS', 'Email', 'LinkedIn Connect', 'LinkedIn Message', '(Manual) Task', '(Manual) Phone call') COMMENT 'SMS, Email, LinkedIn, etc.'");
    }
};

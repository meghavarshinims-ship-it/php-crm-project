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
        //     DB::statement("
        //     ALTER TABLE contacts
        //     ADD FULLTEXT INDEX ft_contacts_name_email
        //     (first_name, last_name, email)
        //     WITH PARSER ngram
        // ");
    }

    public function down(): void
    {
        DB::statement("
            ALTER TABLE contacts
            DROP INDEX ft_contacts_name_email
        ");
    }
};

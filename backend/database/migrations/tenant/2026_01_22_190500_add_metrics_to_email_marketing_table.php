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
        Schema::table('email_marketing', function (Blueprint $table) {
            $table->integer('leads_count')->default(0)->after('max_new_leads_per_day');
            $table->integer('contacts_count')->default(0)->after('leads_count');
            $table->integer('track_count')->default(0)->after('contacts_count');
            $table->integer('replies_count')->default(0)->after('track_count');
            $table->integer('positive_count')->default(0)->after('replies_count');
            $table->integer('emails_count')->default(0)->after('positive_count');
            $table->integer('progress')->default(0)->after('emails_count');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('email_marketing', function (Blueprint $table) {
            $table->dropColumn([
                'leads_count',
                'contacts_count',
                'track_count',
                'replies_count',
                'positive_count',
                'emails_count',
                'progress'
            ]);
        });
    }
};

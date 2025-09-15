<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void {
        Schema::table('calendars', function (Blueprint $table) {
                $table->text('description')->nullable()->after('name');
                $table->unsignedBigInteger('team_member_id')->after('description');
                $table->string('custom_url')->nullable()->unique()->after('team_member_id');
                $table->string('status')->default('active')->after('custom_url');
                $table->time('meeting_duration')->after('status');
                $table->json('days_available')->after('meeting_duration');
                $table->time('start_time')->after('days_available');
                $table->time('end_time')->after('start_time');
            });
    }

    public function down(): void {
    Schema::table('calendars', function (Blueprint $table) {
            $table->dropColumn([
                'description',
                'team_member_id',
                'custom_url',
                'status',
                'meeting_duration',
                'days_available',
                'start_time',
                'end_time',
            ]);
        });
    }
};

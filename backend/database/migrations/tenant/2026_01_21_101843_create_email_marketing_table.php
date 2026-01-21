<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('email_marketing', function (Blueprint $table) {
            $table->id();

            $table->string('name')->index();

            $table->enum('status', ['draft', 'opened', 'paused', 'completed'])->index();

            $table->boolean('is_active')->default(true)->index();

            $table->unsignedBigInteger('profile_id')->nullable()->index();

            $table->unsignedBigInteger('timezone_id');

            $table->boolean('outside_timezone')->default(false);
            $table->boolean('mon')->default(false)->index();
            $table->boolean('tue')->default(false)->index();
            $table->boolean('wed')->default(false)->index();
            $table->boolean('thu')->default(false)->index();
            $table->boolean('fri')->default(false)->index();
            $table->boolean('sat')->default(false)->index();
            $table->boolean('sun')->default(false)->index();

            $table->time('daily_start_time')->nullable();

            $table->time('daily_end_time')->nullable();

            $table->date('campaign_start_date')->nullable()->index();

            $table->date('campaign_end_date')->nullable()->index();

            $table->integer('max_emails_per_day')->nullable();

            $table->integer('max_new_leads_per_day')->nullable();

            $table->tinyInteger('record_status')->default(1)->index();            

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('email_marketing');
    }
};


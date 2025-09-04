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
        Schema::create('opportunities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contact_id')->nullable()->constrained('contacts')->onDelete('cascade');
            $table->string("email")->nullable();
            $table->string("phone_no")->nullable();
            $table->string("opportunity_name")->nullable();
            $table->foreignId('opportunity_stage_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('opportunity_status_id')->nullable()->constrained()->onDelete('cascade');
            $table->decimal('opportunity_value', 15, 2)->default(0);
            $table->unsignedBigInteger('owner_id')->nullable();
            $table->unsignedBigInteger('employee_id')->nullable();
            $table->string("business_name")->nullable();
            $table->string("opportunity_source")->nullable();
            $table->integer('order')->default(0);
            $table->timestamp('won_at')->nullable();
            $table->timestamp('lost_at')->nullable();
            $table->timestamp('last_status_changed_at')->nullable();
            $table->timestamp('last_stage_changed_at')->nullable();
            $table->boolean("is_opportunity_converted")->default(false);

            $table->foreignId('pipline_id')->nullable()->constrained('piplines')->onDelete('cascade');
            $table->string('source')->nullable();
            $table->foreignId('industry_type_id')->nullable()->constrained('industry_types')->onDelete('cascade');
            $table->foreignId('industry_id')->nullable()->constrained('industries')->onDelete('cascade');
            $table->foreignId('interested_id')->nullable()->constrained('interested')->onDelete('cascade');
            $table->foreignId('follow_up_id')->nullable()->constrained('follow_ups')->onDelete('cascade');
            $table->string('priority')->nullable();

            $table->date('date')->nullable();
            $table->time('time')->nullable();
            $table->string('meeting_location')->nullable();
            $table->string('appointment_title')->nullable();

            $table->defaultAuditColumns();

            $table->foreign('owner_id')->references('id')->on('employees')->onDelete('cascade');
            $table->foreign('employee_id')->references('id')->on('employees')->onDelete('cascade');
        });
        
        Schema::create('opportunity_tag', function (Blueprint $table) {
            $table->id();
            $table->foreignId('opportunity_id')->constrained()->onDelete('cascade');
            $table->foreignId('tag_id')->constrained()->onDelete('cascade');
            $table->timestamps();
        });

        Schema::create('opportunity_follower', function (Blueprint $table) {
            $table->id();
            $table->foreignId('opportunity_id')->constrained()->onDelete('cascade');
            $table->unsignedBigInteger('follower_id')->nullable();
            $table->foreign('follower_id')->references('id')->on('employees')->onDelete('cascade');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('opportunities');
        Schema::dropIfExists('opportunity_tag');
        Schema::dropIfExists('opportunity_follower');
    }
};

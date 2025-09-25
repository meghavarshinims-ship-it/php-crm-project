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
        Schema::create('lot_statuses', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('slug')->unique();
            $table->string('color')->nullable()->comment('Hex color code for UI display');
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->text('description')->nullable();
            $table->defaultAuditColumns();
        });

        Schema::create('lots', function (Blueprint $table) {
            $table->id();
            $table->string('lot_number')->unique();
            $table->foreignId('community_id')->constrained('communities');
            $table->foreignId('home_design_id')->nullable()->constrained('home_designs');
            //$table->foreignId('phase_id')->nullable()->constrained('tenant.phases');
            $table->string('phase')->nullable();
            //$table->enum('status', ['available', 'reserved', 'under_contract', 'sold', 'hold', 'construction_started'])->default('available');
            $table->foreignId('lot_status_id')->nullable()->constrained('lot_statuses');

            // Location Details
            $table->string('address')->nullable();
            $table->decimal('lot_size', 10, 2)->nullable()->comment('in square feet');
            $table->decimal('lot_size_acres', 8, 2)->nullable();
            $table->enum('lot_facing', ['north', 'south', 'east', 'west'])->nullable();
            
            // Specifications
            $table->decimal('bedrooms', 3, 1)->nullable();
            $table->decimal('bathrooms', 3, 1)->nullable();
            $table->decimal('garage_capacity', 3, 1)->nullable();
            $table->enum('stories', ['one_story', 'two_story', 'multi_level'])->nullable();
            
            // Pricing & Financials
            $table->decimal('base_price', 15, 2)->nullable();
            $table->decimal('lot_premium_price', 15, 2)->nullable();
            $table->decimal('total_price', 15, 2)->nullable();
            $table->decimal('reservation_fee', 15, 2)->nullable();
            $table->decimal('hoa_fees', 15, 2)->nullable()->comment('Monthly HOA fees');
            
            // Sales & Tracking
            $table->foreignId('buyer_id')->nullable()->constrained('contacts');
            $table->foreignId('sales_agent_id')->nullable()->constrained('users');
            $table->date('contract_date')->nullable();
            $table->date('closing_date')->nullable();
            $table->tinyInteger('is_qmi')->default(0);
            $table->defaultAuditColumns();
        });

        // Phases Table
        // Schema::create('phases', function (Blueprint $table) {
        //     $table->id();
        //     $table->string('name');
        //     $table->foreignId('community_id')->constrained('communities');
        //     $table->text('description')->nullable();
        //     $table->date('start_date')->nullable();
        //     $table->date('completion_date')->nullable();
        //     $table->softDeletes();
        //     $table->timestamps();
        // });

        // Construction Tracking Table
        Schema::create('construction_trackings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lot_id')->constrained('lots');
            $table->enum('construction_status', ['planned', 'permitted', 'under_construction', 'completed'])->default('planned');
            $table->string('permit_number')->nullable();
            $table->date('permit_issued_date')->nullable();
            $table->date('start_date')->nullable();
            $table->date('dig_date')->nullable();
            $table->date('footing_date')->nullable();
            $table->date('foundation_date')->nullable();
            $table->date('framing_date')->nullable();
            $table->date('roofing_date')->nullable();
            $table->date('four_way_date')->nullable();
            $table->date('city_final_date')->nullable();
            $table->date('finishing_date')->nullable();
            $table->date('estimated_completion_date')->nullable();
            $table->date('estimated_move_in_date')->nullable();
            $table->date('final_move_in_date')->nullable();
            $table->date('construction_completed_date')->nullable();
            $table->foreignId('supervisor_id')->nullable()->constrained('users');
            $table->text('notes')->nullable();
            $table->defaultAuditColumns();
        });

        // Pre-Construction Schedule Table
        Schema::create('pre_construction_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lot_id')->constrained('lots');
            $table->date('construction_meeting_scheduled')->nullable();
            $table->date('construction_meeting_held')->nullable();
            $table->date('redesign_start_date')->nullable();
            $table->date('redesign_finish_date')->nullable();
            $table->date('projected_packet_prep_date')->nullable();
            $table->date('packet_prep_completed_date')->nullable();
            $table->text('notes')->nullable();
            $table->defaultAuditColumns();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pre_construction_schedules');
        Schema::dropIfExists('construction_trackings');
        Schema::dropIfExists('lots');
        //Schema::dropIfExists('phases');
    }
};

<?php

use App\Enums\PriorityEnum;
use App\Models\Tenant\Contact;
use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // Contacts table
        Schema::create('contacts', function (Blueprint $table) {
            $table->id();
            $table->string('first_name');
            $table->string('last_name');
            $table->enum('gender', [
                Contact::GENDER_MALE,
                Contact::GENDER_FEMALE,
                Contact::GENDER_OTHER,
            ])->nullable();
            $table->enum('status', [
                Contact::STATUS_PROTECT,
                Contact::STATUS_UNPROTECT,
            ])->nullable();
            $table->boolean("sell_through")->nullable();
            $table->boolean("lease_through")->nullable();
            $table->string('nick_name')->nullable();
            $table->string('email')->nullable();
            $table->string('phone_no')->nullable();
            $table->string('password')->nullable();
            $table->string('home_phone_no')->nullable();
            $table->text('address')->nullable();
            $table->string("office_no")->nullable();
            $table->unsignedBigInteger('country_id')->nullable();
            $table->unsignedBigInteger('state_id')->nullable();
            $table->unsignedBigInteger('city_id')->nullable();
            $table->unsignedBigInteger('timezone_id')->nullable();
            // $table->foreignId('city_id')->nullable()->constrained()->onDelete('cascade');
            // $table->foreignId('country_id')->nullable()->constrained()->onDelete('cascade');
            // $table->foreignId('state_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('price_range_id')->nullable()->constrained()->onDelete('cascade');
            $table->string("zip_code")->nullable();
            $table->boolean("financial_fit")->nullable();
            $table->text('description')->nullable();
            $table->text('home_type')->nullable();
            $table->foreignId('social_reference_id')->nullable()->constrained()->onDelete('cascade');
            $table->dateTime("project_deadline")->nullable();
            $table->string("bedrooms")->nullable();
            $table->string("job_title")->nullable();
            $table->string("facebook_url")->nullable();
            $table->string("instagram_url")->nullable();
            $table->string("linkedin_url")->nullable();
            $table->dateTime("estimated_move_in")->nullable();
            $table->text('additional_information')->nullable();
            $table->text('no_of_people')->nullable();
            $table->string('business_email')->nullable();
            $table->boolean('is_email_subscribed')->default(true);
            $table->boolean('is_message_subscribed')->default(true);
            $table->string("business_name")->nullable();
            $table->dateTime("first_contact_date")->nullable();
            $table->dateTime("second_contact_date")->nullable();
            $table->boolean('currently_renting')->nullable();
            $table->string('no_of_children')->nullable();
            $table->foreignId('pipline_id')->nullable()->constrained()->onDelete('cascade');
            $table->boolean('dnd_whatsapp')->default(false);
            $table->boolean('dnd_sms')->default(false);
            $table->boolean('dnd_call')->default(false);
            $table->boolean('dnd_mail')->default(false);
            $table->string('priority')->default(PriorityEnum::PRIORITY_HIGH);
            $table->unsignedBigInteger('agent_id')->nullable();
            $table->dateTime("agent_assign_date")->nullable();
            $table->string("home_budget")->nullable();
            $table->string("intend_to_buy")->nullable();
            $table->string("employer_name")->nullable();
            $table->longText("special_instruction")->nullable();

            $table->defaultAuditColumns();
            $table->foreign('agent_id')->references('id')->on('employees')->onDelete('cascade');
        });

        // Secondary contacts table
        Schema::create('secondary_contacts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contact_id')->nullable()->constrained('contacts')->onDelete('cascade');
            $table->string('first_name');
            $table->string('last_name');
            $table->string('relationship')->nullable();
            $table->string('email')->nullable();
            $table->string('mobile_no')->nullable();
            $table->longText('notes')->nullable();
            // $table->enum('gender', ['male', 'female', 'other'])->nullable();
            $table->defaultAuditColumns();
        });

        // Tags table
        Schema::create('tags', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->defaultAuditColumns();
        });

        Schema::create('contact_tag', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contact_id')->constrained()->onDelete('cascade');
            $table->foreignId('tag_id')->constrained()->onDelete('cascade');
            $table->timestamps();
            $table->timestamp("deleted_at")->nullable();
        });

        Schema::create('contact_home_requirement', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contact_id')->constrained()->onDelete('cascade');
            $table->foreignId('home_requirement_id')->constrained()->onDelete('cascade');
            $table->timestamps();
            $table->timestamp("deleted_at")->nullable();
        });

        Schema::create('contact_city', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contact_id')->constrained()->onDelete('cascade');
            $table->unsignedBigInteger('city_id');
            // $table->foreignId('city_id')->constrained()->onDelete('cascade');
            $table->timestamps();
            $table->timestamp("deleted_at")->nullable();
        });

        Schema::create('contact_community', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contact_id')->constrained()->onDelete('cascade');
            $table->foreignId('community_id')->constrained()->onDelete('cascade');
            $table->timestamps();
            $table->timestamp("deleted_at")->nullable();
        });

        Schema::create('contact_region', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contact_id')->constrained()->onDelete('cascade');
            $table->foreignId('region_id')->constrained()->onDelete('cascade');
            $table->timestamps();
            $table->timestamp("deleted_at")->nullable();
        });

        Schema::create('contact_home_design', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contact_id')->constrained()->onDelete('cascade');
            $table->foreignId('home_design_id')->constrained()->onDelete('cascade');
            $table->timestamps();
            $table->timestamp("deleted_at")->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contact_tag');
        Schema::dropIfExists('contact_home_requirement');
        Schema::dropIfExists('tags');
        Schema::dropIfExists('secondary_contacts');
        Schema::dropIfExists('contacts');
        Schema::dropIfExists('contact_city');
        Schema::dropIfExists('contact_community');
        Schema::dropIfExists('contact_region');
        Schema::dropIfExists('contact_home_design');
    }
};

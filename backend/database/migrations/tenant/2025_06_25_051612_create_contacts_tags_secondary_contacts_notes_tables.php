<?php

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
            $table->foreignId('city_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('country_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('state_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('price_range_id')->nullable()->constrained()->onDelete('cascade');
            $table->string("zip_code")->nullable();
            $table->boolean("financial_fit")->nullable();
            $table->timestamps();
            $table->softDeletes();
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
            // $table->enum('gender', ['male', 'female', 'other'])->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        // Tags table
        Schema::create('tags', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->timestamps();
        });

        Schema::create('contact_tag', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contact_id')->constrained()->onDelete('cascade');
            $table->foreignId('tag_id')->constrained()->onDelete('cascade');
            $table->timestamps();
            $table->timestamp("deleted_at")->nullable();
        });

        Schema::create('contact_city', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contact_id')->constrained()->onDelete('cascade');
            $table->foreignId('city_id')->constrained()->onDelete('cascade');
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
        Schema::dropIfExists('tags');
        Schema::dropIfExists('secondary_contacts');
        Schema::dropIfExists('contacts');
        Schema::dropIfExists('contact_city');
        Schema::dropIfExists('contact_community');
        Schema::dropIfExists('contact_region');
        Schema::dropIfExists('contact_home_design');
    }
};

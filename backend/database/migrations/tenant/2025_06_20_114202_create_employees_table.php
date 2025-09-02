<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('employees', function (Blueprint $table) {
            $table->id();


            // Login Details
            $table->string('username')->unique();
            $table->string('password');

            // Personal Details
            $table->string('first_name');
            $table->string('last_name')->nullable();
            $table->string('work_email')->unique();
            $table->string('personal_email')->nullable()->unique();
            $table->string('mobile_no')->nullable();
            $table->string('work_phone_no')->nullable();
            $table->unsignedBigInteger('country_id')->nullable();
            $table->unsignedBigInteger('state_id')->nullable();
            $table->unsignedBigInteger('city_id')->nullable();
            $table->string('address')->nullable();
            $table->string('employee_id')->unique();
            $table->string('profile_picture')->nullable();
            $table->date('date_of_birth')->nullable();

            // Work Details
            $table->string('job_title');
            $table->unsignedBigInteger('role_id')->nullable();
            $table->json('permissions')->nullable();


            // Pay Details
            $table->enum('salary_type', ['Monthly', 'Hourly','Bi-weekly','Weekly','Daily','Annual','Semi-monthly'])->nullable();
            $table->decimal('current_pay', 12, 2)->nullable();
            $table->date('salary_effective_date')->nullable();

            // Emergency Contact
            $table->string('emergency_first_name')->nullable();
            $table->string('emergency_last_name')->nullable();
            $table->string('emergency_relationship')->nullable();
            $table->string('emergency_email')->nullable();
            $table->string('emergency_mobile_no')->nullable();

            $table->boolean('is_active')->default(true);
            $table->defaultAuditColumns();

            // Foreign keys

            $table->foreign('role_id')->references('id')->on('roles')->onDelete('set null');
            // $table->foreign('country_id')->references('id')->on('countries')->onDelete('restrict');
            // $table->foreign('state_id')->references('id')->on('states')->onDelete('restrict');

            $table->foreignId('language_id')->nullable()->constrained('languages')->onDelete('cascade');
            $table->foreignId('calendar_id')->nullable()->constrained('calendars')->onDelete('cascade');
            $table->boolean('is_signature_enabled')->default(false);
            $table->longText("signature_description")->nullable();
            $table->boolean('is_signature_quoted')->default(false);

            $table->json('opportunity_listing_settings')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('employees');
    }
};

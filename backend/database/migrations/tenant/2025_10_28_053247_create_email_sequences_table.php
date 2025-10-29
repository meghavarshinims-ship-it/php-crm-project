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
        Schema::create('email_sequences', function (Blueprint $table) {
 
            $table->id();
            $table->string('name');
            $table->string('status')->nullable(); // should be string, not text (short value like 'active', 'paused', etc.)
 
            // Enrollment stats
            $table->integer('total_enrolled')->default(0);
            $table->integer('active_enrolled')->default(0);
 
            // Email engagement metrics
            $table->integer('emails_delivered')->default(0);
            $table->integer('emails_opened')->default(0);
            $table->integer('emails_clicked')->default(0);
            $table->integer('emails_replied')->default(0);
            $table->integer('emails_bounced')->default(0);
 
            $table->boolean('allow_reentry')->default(false)
                ->comment('Allow a contact to re-enter the workflow once left.');
            $table->boolean('allow_multiple_opportunities')->default(false)
                ->comment('Allow multiple opportunities per contact in the workflow.');
            $table->boolean('stop_on_response')->default(false)
                ->comment('Stop workflow if the contact replies to a message.');
 
            $table->unsignedBigInteger('timezone_id')->nullable()
                ->comment('Timezone for workflow execution (e.g. account timezone).');

            $table->boolean('specific_time')->default(false)
                ->comment('Restrict actions to a specific time window.');

            $table->time('start_time')->nullable();
            $table->time('end_time')->nullable();

            $table->boolean('include_sunday')->default(false);
            $table->boolean('include_monday')->default(false);
            $table->boolean('include_tuesday')->default(false);
            $table->boolean('include_wednesday')->default(false);
            $table->boolean('include_thursday')->default(false);
            $table->boolean('include_friday')->default(false);
            $table->boolean('include_saturday')->default(false);

            $table->string('from_name')->nullable();
            $table->string('from_email')->nullable();
            $table->string('from_number')->nullable()
                ->comment('Default SMS from number.');

            $table->boolean('mark_as_read')->default(false)
                ->comment('Mark conversations as read when interacted.');

            $table->defaultAuditColumns();
        });
    }
 
    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('email_sequences');
    }
};
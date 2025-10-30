<?php
 
use Illuminate\Database\Migrations\Migration;

use Illuminate\Database\Schema\Blueprint;

use Illuminate\Support\Facades\Schema;
 
return new class extends Migration

{

    public function up(): void

    {

        Schema::create('email_sequences_steps', function (Blueprint $table) {

            $table->id();
 
            // Dropdowns

            $table->enum('system_type', ['Automated', 'Manual'])

                ->comment('Automated or Manual');
 
            $table->enum('content_type', [

                'SMS',

                'Email',

                'LinkedIn Connect',

                'LinkedIn Message',

                '(Manual) Task',

                '(Manual) Phone call'

            ])->comment('SMS, Email, LinkedIn, etc.');
 
            $table->enum('template_type', [

                'New Template',

                'New from Existing',

                'Manage Templates'

            ])->comment('New Template, New from Existing, Manage Templates');
 
            // Foreign key to email_templates_sequences

            $table->unsignedBigInteger('template_id')->nullable()->comment('FK: email_templates_sequences.id');

            $table->foreign('template_id')

                ->references('id')

                ->on('email_templates_sequences')

                ->onDelete('set null')

                ->onUpdate('cascade');
 
            // 🔹 New Foreign key to email_sequences

            $table->unsignedBigInteger('sequences_id')->nullable()->comment('FK: email_sequences.id');

            $table->foreign('sequences_id')

                ->references('id')

                ->on('email_sequences')

                ->onDelete('cascade')

                ->onUpdate('cascade');
 
            // Additional fields

            $table->string('action_name', 150)->nullable()->comment('Action name for the step');

            $table->string('from_name', 150)->nullable()->comment('Sender name');

            $table->string('from_email', 150)->nullable()->comment('Sender email address');

            $table->string('cc', 255)->nullable()->comment('CC email addresses (comma separated)');

            $table->string('bcc', 255)->nullable()->comment('BCC email addresses (comma separated)');

            $table->string('subject', 255)->nullable()->comment('Email subject line');

            $table->text('content_tags')->nullable()->comment('Content or merge tags used in email body');
 
            $table->string('step_type', 50)

                ->default('Action')

                ->comment('Defines whether the step performs an action or waits');
 
            $table->string('wait_for', 50)->nullable()->comment('Wait for condition (e.g. time, trigger)');

            $table->string('wait_for_duration', 50)->nullable()->comment('Duration to wait before next step (e.g. 2 days)');

            $table->time('execution_time')->nullable()->comment('Time of day to execute the step');
 
            // Common audit columns (custom macro)

            $table->defaultAuditColumns();

        });

    }
 
    public function down(): void

    {

        Schema::table('email_sequences_steps', function (Blueprint $table) {

            $table->dropForeign(['template_id']);

            $table->dropForeign(['sequences_id']);

        });
 
        Schema::dropIfExists('email_sequences_steps');

    }

};

 
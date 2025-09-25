<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::connection('tenant')->table('email_logs', function (Blueprint $table) {
            // Add parent_id to link replies to original emails
            $table->unsignedBigInteger('parent_id')->nullable()->after('id');
            
            // Add fields for better reply tracking
            $table->string('message_id')->nullable()->after('subject'); 
            $table->string('thread_id')->nullable()->after('message_id'); 
            $table->string('in_reply_to')->nullable()->after('thread_id'); 
            $table->text('references')->nullable()->after('in_reply_to');
            $table->string('email_type')->default('sent')->after('references');
            $table->string('provider')->nullable()->after('email_type'); 
            $table->timestamp('received_at')->nullable()->after('sent_at');
            
            // Add foreign key for parent relationship
            $table->foreign('parent_id')->references('id')->on('email_logs')->onDelete('cascade');
            
            // Add indexes for better performance
            $table->index(['parent_id']);
            $table->index(['message_id']);
            $table->index(['thread_id']);
            $table->index(['email_type']);
            $table->index(['provider']);
        });
    }

    public function down()
    {
        Schema::connection('tenant')->table('email_logs', function (Blueprint $table) {
            $table->dropForeign(['parent_id']);
            $table->dropColumn([
                'parent_id',
                'message_id', 
                'thread_id',
                'in_reply_to',
                'references',
                'email_type',
                'provider',
                'received_at'
            ]);
        });
    }
};
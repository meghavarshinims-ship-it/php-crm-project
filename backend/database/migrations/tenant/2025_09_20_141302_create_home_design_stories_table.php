<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('home_design_stories', function (Blueprint $table) {
            $table->id();
            $table->string("title")->nullable();
            $table->text("content")->nullable();
            $table->defaultAuditColumns(); // your custom audit macro
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('home_design_stories');
    }
};

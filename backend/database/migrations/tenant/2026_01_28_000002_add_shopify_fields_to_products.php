<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up()
    {
        Schema::connection('tenant')->table('products', function (Blueprint $table) {
            $table->bigInteger('shopify_product_id')->nullable()->index();
            $table->string('shopify_shop_domain')->nullable();
            $table->timestamp('shopify_synced_at')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn(['shopify_product_id', 'shopify_shop_domain', 'shopify_synced_at']);
        });
    }
};

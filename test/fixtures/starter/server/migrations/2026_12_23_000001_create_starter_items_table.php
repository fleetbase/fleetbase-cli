<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('starter_items', function (Blueprint $table) {
            $table->increments('id');
            $table->char('uuid', 36)->nullable()->unique();
            $table->string('public_id')->nullable()->unique();
            $table->char('company_uuid', 36)->nullable()->index();
            $table->char('created_by_uuid', 36)->nullable()->index();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('status')->default('active')->index();
            $table->integer('price')->nullable();
            $table->string('currency', 3)->nullable();
            $table->json('meta')->nullable();
            $table->softDeletes();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('starter_items');
    }
};

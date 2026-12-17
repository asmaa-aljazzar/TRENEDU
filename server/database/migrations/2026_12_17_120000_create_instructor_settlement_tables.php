<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('instructor_stripe_accounts', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('instructor_id')->unique()->constrained('users')->restrictOnDelete();
            $table->uuid('provisioning_key')->unique();
            $table->char('country', 2);
            $table->string('stripe_account_id')->nullable()->unique();
            $table->timestamps();
        });

        Schema::create('instructor_settlements', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->unique()->constrained()->restrictOnDelete();
            $table->foreignId('instructor_id')->constrained('users')->restrictOnDelete();
            $table->string('status')->default('pending');
            $table->timestamp('release_at');
            $table->timestamp('next_attempt_at')->nullable()->index();
            $table->timestamp('first_transfer_attempt_at')->nullable();
            $table->unsignedInteger('transfer_amount')->nullable();
            $table->unsignedInteger('reversed_amount')->default(0);
            $table->string('stripe_transfer_id')->nullable()->unique();
            $table->string('source_charge_id')->nullable();
            $table->string('destination_account_id')->nullable();
            $table->string('reason')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('instructor_settlements');
        Schema::dropIfExists('instructor_stripe_accounts');
    }
};

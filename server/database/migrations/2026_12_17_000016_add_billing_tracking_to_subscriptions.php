<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->uuid('checkout_key')->nullable()->unique();
            $table->json('checkout_parameters')->nullable();
            $table->string('paid_invoice_id')->nullable();
            $table->timestamp('paid_through_at')->nullable();
            $table->json('billing_alerts')->nullable();
            $table->index(['instructor_id', 'status']);
        });
    }

    public function down(): void
    {
        // InnoDB can replace the foreign key's automatic index with the composite index.
        if (in_array(Schema::getConnection()->getDriverName(), ['mysql', 'mariadb'], true)
            && ! Schema::hasIndex('subscriptions', ['instructor_id'])) {
            Schema::table('subscriptions', function (Blueprint $table) {
                $table->index('instructor_id');
            });
        }

        Schema::table('subscriptions', function (Blueprint $table) {
            $table->dropUnique(['checkout_key']);
            $table->dropIndex(['instructor_id', 'status']);
            $table->dropColumn(['checkout_key', 'checkout_parameters', 'paid_invoice_id', 'paid_through_at', 'billing_alerts']);
        });
    }
};

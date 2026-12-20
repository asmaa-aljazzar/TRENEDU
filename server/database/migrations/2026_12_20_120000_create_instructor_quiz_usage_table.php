<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('instructor_quiz_usage', function (Blueprint $table) {
            $table->id();
            $table->foreignId('instructor_id')->constrained('users')->cascadeOnDelete();
            $table->date('month');
            $table->index(['instructor_id', 'month']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('instructor_quiz_usage');
    }
};

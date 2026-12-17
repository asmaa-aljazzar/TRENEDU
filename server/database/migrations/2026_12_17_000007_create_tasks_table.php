<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lesson_id')->constrained()->restrictOnDelete();
            $table->string('title');
            $table->enum('type', ['quiz', 'assignment']);
            $table->text('instructions')->nullable();
            $table->json('questions')->nullable();
            $table->boolean('is_ai_generated')->default(false);
            $table->timestamp('due_at')->nullable();
            $table->unsignedTinyInteger('pass_score')->default(60);
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tasks');
    }
};

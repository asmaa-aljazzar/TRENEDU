<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Submission extends Model
{
    use HasFactory;

    public function scopePendingForInstructor(Builder $query, int $instructorId): Builder
    {
        return $query->where('status', 'submitted')
            ->whereHas('task', fn (Builder $task) => $task->withoutTrashed()
                ->whereHas('lesson', fn (Builder $lesson) => $lesson->withoutTrashed()
                    ->whereHas('course', fn (Builder $course) => $course->withoutTrashed()
                        ->where('instructor_id', $instructorId))));
    }

    public function scopeWithPendingReviewDetails(Builder $query): Builder
    {
        return $query->with(['task:id,lesson_id,title,type', 'task.lesson:id,course_id,title', 'task.lesson.course:id,title'])
            ->orderBy('submitted_at')->orderBy('id');
    }

    protected $fillable = [
        'task_id',
        'student_id',
        'attempt_number',
        'answers',
        'file_url',
        'ai_feedback',
        'ai_suggested_grade',
        'grade',
        'status',
        'submitted_at',
        'graded_at',
    ];

    protected function casts(): array
    {
        return [
            'attempt_number' => 'integer',
            'answers' => 'array',
            'grade' => 'integer',
            'ai_suggested_grade' => 'integer',
            'submitted_at' => 'datetime',
            'graded_at' => 'datetime',
        ];
    }

    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class)->withTrashed();
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id')->withTrashed();
    }
}

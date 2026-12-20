<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Enrollment extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'course_id',
        'order_id',
        'status',
        'enrolled_at',
        'completed_at',
        'revoked_at',
    ];

    protected function casts(): array
    {
        return [
            'enrolled_at' => 'datetime',
            'completed_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    public function scopeAllowsContent(Builder $query): Builder
    {
        return $query->whereIn('enrollments.status', ['active', 'completed'])->whereNull('enrollments.revoked_at');
    }

    public function scopeWithLessonProgressCounts(Builder $query): Builder
    {
        return $query->select('enrollments.*')
            ->addSelect([
                'total_lessons' => Lesson::query()->selectRaw('count(*)')
                    ->whereColumn('lessons.course_id', 'enrollments.course_id'),
            ])
            ->withCount([
                'lessonProgress as completed_lessons' => fn (Builder $progress) => $progress
                    ->whereNotNull('completed_at')
                    ->whereHas('lesson', fn (Builder $lesson) => $lesson->withoutTrashed()
                        ->whereColumn('lessons.course_id', 'enrollments.course_id')),
            ]);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id')->withTrashed();
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class)->withTrashed();
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function lessonProgress(): HasMany
    {
        return $this->hasMany(LessonProgress::class);
    }
}

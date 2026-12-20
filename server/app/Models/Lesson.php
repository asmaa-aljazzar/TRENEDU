<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Lesson extends Model
{
    use HasFactory;
    use SoftDeletes;

    protected $fillable = [
        'course_id',
        'title',
        'youtube_id',
        'content',
        'position',
        'estimated_minutes',
    ];

    protected function casts(): array
    {
        return [
            'position' => 'integer',
            'estimated_minutes' => 'integer',
        ];
    }

    public function studyMinutes(): int
    {
        if ($this->estimated_minutes !== null) {
            return $this->estimated_minutes;
        }

        $words = preg_match_all('/[\p{L}\p{N}]+/u', strip_tags($this->content ?? ''));
        // Older lessons do not store video runtimes, so use a planning allowance for videos.
        return max(1, (int) ceil($words / 200) + ($this->youtube_id ? 10 : 0));
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class)->withTrashed();
    }

    public function resources(): HasMany
    {
        return $this->hasMany(Resource::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function lessonProgress(): HasMany
    {
        return $this->hasMany(LessonProgress::class);
    }
}

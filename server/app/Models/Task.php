<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Task extends Model
{
    use HasFactory;
    use SoftDeletes;

    protected $fillable = [
        'lesson_id',
        'title',
        'type',
        'instructions',
        'questions',
        'is_ai_generated',
        'due_at',
        'pass_score',
    ];

    protected $hidden = [
        'questions',
    ];

    protected function casts(): array
    {
        return [
            'questions' => 'array',
            'is_ai_generated' => 'boolean',
            'due_at' => 'datetime',
            'pass_score' => 'integer',
        ];
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class)->withTrashed();
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(Submission::class);
    }
}

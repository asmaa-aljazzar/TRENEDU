<?php

namespace App\Http\Requests\Progress;

use App\Models\LessonProgress;
use Illuminate\Foundation\Http\FormRequest;

class UpdateProgressRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('learn', [LessonProgress::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return [
            'is_completed' => ['missing'],
            'event' => ['required', 'in:open,start,sample'],
            'position' => ['required_unless:event,open', 'numeric', 'between:0,86400'],
            'duration' => ['required_unless:event,open', 'numeric', 'between:1,86400'],
            'video_id' => ['required_unless:event,open', 'string', 'max:32'],
            'enrollment_id' => ['prohibited'],
            'student_id' => ['prohibited'],
            'course_id' => ['prohibited'],
            'lesson_id' => ['prohibited'],
            'completed_at' => ['prohibited'],
        ];
    }
}

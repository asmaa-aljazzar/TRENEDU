<?php

namespace App\Http\Requests\Review;

use App\Models\Review;
use Illuminate\Foundation\Http\FormRequest;

class ModerateReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('moderate', [Review::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return [
            'is_hidden' => ['required', 'boolean'],
            'rating' => ['missing'],
            'comment' => ['missing'],
            'student_id' => ['missing'],
            'course_id' => ['missing'],
        ];
    }
}

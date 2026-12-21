<?php

namespace App\Http\Requests\Review;

use App\Models\Review;
use Illuminate\Foundation\Http\FormRequest;

class SaveReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        $course = $this->route('course');
        $review = $this->route('review');

        return $review
            ? $this->user()->can('update', [$review, $course])
            : $this->user()->can('create', [Review::class, $course]);
    }

    public function rules(): array
    {
        $ratingRules = ['required', 'integer', 'between:1,5'];
        if ($this->isMethod('PATCH')) {
            array_unshift($ratingRules, 'sometimes');
        }

        return [
            'rating' => $ratingRules,
            'instructor_rating' => ['sometimes', 'integer', 'between:1,5'],
            'instructor_comment' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'comment' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'student_id' => ['missing'],
            'course_id' => ['missing'],
            'is_hidden' => ['missing'],
        ];
    }
}

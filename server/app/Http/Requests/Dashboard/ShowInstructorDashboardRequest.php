<?php

namespace App\Http\Requests\Dashboard;

use App\Models\Course;
use Illuminate\Foundation\Http\FormRequest;

class ShowInstructorDashboardRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('teach', Course::class);
    }

    public function rules(): array
    {
        $toRules = ['sometimes', 'required', 'date_format:Y-m-d'];
        if ($this->filled('earnings_from')) {
            $toRules[] = 'after_or_equal:earnings_from';
        }

        return [
            'course_limit' => ['sometimes', 'integer', 'between:1,50'],
            'enrollment_limit' => ['sometimes', 'integer', 'between:1,50'],
            'submission_limit' => ['sometimes', 'integer', 'between:1,50'],
            'earnings_from' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'earnings_to' => $toRules,
            'instructor_id' => ['missing'],
        ];
    }
}

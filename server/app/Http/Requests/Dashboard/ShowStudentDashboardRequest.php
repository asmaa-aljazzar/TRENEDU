<?php

namespace App\Http\Requests\Dashboard;

use App\Models\Enrollment;
use Illuminate\Foundation\Http\FormRequest;

class ShowStudentDashboardRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('learn', Enrollment::class);
    }

    public function rules(): array
    {
        return [
            'course_limit' => ['sometimes', 'integer', 'between:1,50'],
            'task_limit' => ['sometimes', 'integer', 'between:1,50'],
            'due_within_days' => ['sometimes', 'integer', 'between:1,90'],
            'student_id' => ['missing'],
        ];
    }
}

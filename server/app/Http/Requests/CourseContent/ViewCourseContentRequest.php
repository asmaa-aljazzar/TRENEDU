<?php

namespace App\Http\Requests\CourseContent;

use App\Models\Enrollment;
use Illuminate\Foundation\Http\FormRequest;

class ViewCourseContentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('accessContent', [Enrollment::class, $this->route('course')]);
    }
}

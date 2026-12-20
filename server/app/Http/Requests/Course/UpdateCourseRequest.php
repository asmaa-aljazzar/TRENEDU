<?php

namespace App\Http\Requests\Course;

use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateCourseRequest extends StoreCourseRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('editDetails', $this->route('course'));
    }

    public function rules(): array
    {
        $presence = $this->isMethod('PATCH') ? ['sometimes', 'required'] : ['required'];

        return [
            ...$this->contentRules($presence, $presence),
            'cover_image' => ['sometimes', ...$this->coverRules()],
            'instructor_id' => ['prohibited'],
            'status' => ['sometimes', 'required', Rule::in($this->user()->role === 'admin'
                ? ['draft', 'pending_review', 'published', 'rejected', 'archived']
                : ['draft', 'pending_review'])],
            'published_at' => ['prohibited'],
            'ai_review_note' => ['prohibited'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($this->input('status') !== 'published' || $validator->errors()->has('status')) {
                return;
            }

            $instructor = $this->route('course')->instructor;
            if (! $instructor || $instructor->trashed() || $instructor->status !== 'active'
                || $instructor->role !== 'instructor'
                || ! $instructor->instructorProfile()->where('approval_status', 'approved')->exists()) {
                $validator->errors()->add('status', 'Only courses owned by an active, approved instructor can be published.');
            }
        });
    }
}

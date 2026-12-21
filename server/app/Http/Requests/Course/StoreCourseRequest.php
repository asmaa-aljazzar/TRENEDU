<?php

namespace App\Http\Requests\Course;

use App\Models\Course;
use App\Models\InstructorProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreCourseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', Course::class);
    }

    public function rules(): array
    {
        return [
            ...$this->contentRules(['required'], ['sometimes', 'required']),
            'cover_image' => [Rule::requiredIf($this->user()->role === 'instructor'), ...$this->coverRules()],
            'instructor_id' => $this->user()->role === 'admin'
                ? ['required', 'integer', Rule::exists('users', 'id')->where('role', 'instructor')
                    ->where('status', 'active')->whereNull('deleted_at')]
                : ['prohibited'],
            'status' => ['prohibited'],
            'published_at' => ['prohibited'],
            'ai_review_note' => ['prohibited'],
        ];
    }

    protected function coverRules(): array
    {
        return ['image', 'mimes:jpg,jpeg,png,webp', 'max:5120'];
    }

    protected function contentRules(array $required, array $optional): array
    {
        return [
            'category_id' => [...$required, 'integer', 'exists:categories,id'],
            'title' => [...$required, 'string', 'max:255'],
            'slug' => [...$required, 'string', 'max:255', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('courses', 'slug')->ignore($this->route('course'))],
            'description' => [...$required, 'string', 'max:10000'],
            'language' => [...$optional, 'string', 'max:10', 'regex:/^[a-z]{2,3}(?:-[A-Z]{2})?$/'],
            'level' => [...$optional, Rule::in(['beginner', 'intermediate', 'advanced', 'all_levels'])],
            'price' => [...$optional, 'numeric', 'decimal:0,2', 'min:0', 'max:9999999999.99'],
            'currency' => [...$optional, Rule::in(['USD'])],
            'intro_youtube_id' => ['sometimes', 'nullable', 'string', 'regex:/^[A-Za-z0-9_-]{11}$/'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($this->user()->role !== 'admin' || $validator->errors()->has('instructor_id')) {
                return;
            }

            $approved = InstructorProfile::query()
                ->where('user_id', $this->input('instructor_id'))
                ->where('approval_status', 'approved')->exists();

            if (! $approved) {
                $validator->errors()->add('instructor_id', 'Choose an approved instructor.');
            }
        });
    }
}

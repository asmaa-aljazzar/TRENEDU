<?php

namespace App\Http\Requests\Submission;

use App\Models\Submission;
use Illuminate\Foundation\Http\FormRequest;

class IndexSubmissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $ability = $this->routeIs('student.*') ? 'participate' : 'review';

        return $this->user()->can($ability, [Submission::class, $this->route('task')]);
    }

    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ];
    }
}

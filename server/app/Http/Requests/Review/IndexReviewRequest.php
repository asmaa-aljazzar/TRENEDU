<?php

namespace App\Http\Requests\Review;

use App\Models\Review;
use Illuminate\Foundation\Http\FormRequest;

class IndexReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        $ability = $this->routeIs('student.*') ? 'viewAny' : 'inspect';

        return $this->user()->can($ability, [Review::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ];
    }
}

<?php

namespace App\Http\Requests\Lesson;

use App\Models\Resource;
use Illuminate\Foundation\Http\FormRequest;

class IndexResourceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('viewAny', [Resource::class, $this->route('lesson')]);
    }

    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ];
    }
}

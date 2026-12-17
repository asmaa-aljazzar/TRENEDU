<?php

namespace App\Http\Requests\Review;

use App\Models\ReviewReport;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexReviewReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('moderate', ReviewReport::class);
    }

    public function rules(): array
    {
        return [
            'status' => ['sometimes', 'required', Rule::in(['pending', 'resolved', 'dismissed', 'all'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ];
    }
}

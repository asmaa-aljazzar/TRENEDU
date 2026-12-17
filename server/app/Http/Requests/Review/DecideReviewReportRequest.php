<?php

namespace App\Http\Requests\Review;

use App\Models\ReviewReport;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DecideReviewReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('moderate', ReviewReport::class);
    }

    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in(['resolved', 'dismissed'])],
            'reason' => ['missing'],
            'reporter_id' => ['missing'],
            'review_id' => ['missing'],
            'resolved_by' => ['missing'],
            'resolved_at' => ['missing'],
            'is_hidden' => ['missing'],
        ];
    }
}

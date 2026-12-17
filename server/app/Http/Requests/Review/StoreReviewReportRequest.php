<?php

namespace App\Http\Requests\Review;

use App\Models\ReviewReport;
use Illuminate\Foundation\Http\FormRequest;

class StoreReviewReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', [
            ReviewReport::class,
            $this->route('course'),
            $this->route('review'),
            $this->routeIs('instructor.*'),
        ]);
    }

    public function rules(): array
    {
        return [
            'reason' => ['required', 'string', 'max:2000'],
            'reporter_id' => ['missing'],
            'review_id' => ['missing'],
            'status' => ['missing'],
            'resolved_by' => ['missing'],
            'resolved_at' => ['missing'],
        ];
    }
}

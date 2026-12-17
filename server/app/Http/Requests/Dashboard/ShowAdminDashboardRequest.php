<?php

namespace App\Http\Requests\Dashboard;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class ShowAdminDashboardRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage', User::class);
    }

    public function rules(): array
    {
        $limit = ['sometimes', 'integer', 'between:1,50'];
        $to = ['sometimes', 'required', 'date_format:Y-m-d'];

        if ($this->filled('revenue_from')) {
            $to[] = 'after_or_equal:revenue_from';
        }

        return [
            'user_limit' => $limit,
            'course_limit' => $limit,
            'enrollment_limit' => $limit,
            'order_limit' => $limit,
            'revenue_from' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'revenue_to' => $to,
        ];
    }
}

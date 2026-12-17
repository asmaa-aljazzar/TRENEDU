<?php

namespace App\Http\Requests\Order;

use App\Models\Order;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        if ($this->routeIs('student.*')) {
            return $this->user()->can('learnerHistory', Order::class);
        }
        if ($this->routeIs('instructor.*')) {
            return $this->user()->can('instructorHistory', [Order::class, $this->route('course')]);
        }

        return $this->user()->can('adminHistory', Order::class);
    }

    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
            'status' => ['sometimes', 'required', Rule::in(['pending', 'completed', 'failed', 'cancelled', 'refunded'])],
        ];
    }
}

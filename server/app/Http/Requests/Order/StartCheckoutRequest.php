<?php

namespace App\Http\Requests\Order;

use App\Models\Order;
use Illuminate\Foundation\Http\FormRequest;

class StartCheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('checkout', [Order::class, $this->route('course')]);
    }

    public function rules(): array
    {
        return [
            'amount' => ['missing'],
            'currency' => ['missing'],
            'student_id' => ['missing'],
            'course_id' => ['missing'],
            'status' => ['missing'],
            'success_url' => ['missing'],
            'cancel_url' => ['missing'],
        ];
    }
}

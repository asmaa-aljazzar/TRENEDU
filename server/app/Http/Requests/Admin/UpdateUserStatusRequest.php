<?php

namespace App\Http\Requests\Admin;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage', User::class);
    }

    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in(['active', 'suspended'])],
            'id' => ['missing'],
            'user_id' => ['missing'],
            'name' => ['missing'],
            'email' => ['missing'],
            'role' => ['missing'],
            'password' => ['missing'],
            'email_verified_at' => ['missing'],
            'remember_token' => ['missing'],
            'deleted_at' => ['missing'],
        ];
    }
}

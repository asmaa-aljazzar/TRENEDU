<?php

namespace App\Http\Requests\Admin;

use App\Http\Requests\Auth\EmailRequest;

class StoreInstructorRequest extends EmailRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'admin';
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [...parent::rules()['email'], 'unique:users,email'],
            'locale' => ['sometimes', 'in:en,ar'],
            'headline' => ['nullable', 'string', 'max:255'],
            'bio' => ['nullable', 'string', 'max:10000'],
            'portfolio_url' => ['nullable', 'url:http,https', 'max:2048'],
            'requires_approval' => ['sometimes', 'boolean'],
            'password' => ['prohibited'],
            'role' => ['prohibited'],
            'status' => ['prohibited'],
            'email_verified_at' => ['prohibited'],
            'approval_status' => ['prohibited'],
            'approved_by' => ['prohibited'],
            'approved_at' => ['missing'],
            'rejection_reason' => ['missing'],
        ];
    }
}

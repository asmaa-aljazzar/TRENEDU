<?php

namespace App\Http\Requests\Lesson;

use App\Models\Resource;
use Illuminate\Foundation\Http\FormRequest;

class StoreResourceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', [Resource::class, $this->route('lesson')]);
    }

    public function rules(): array
    {
        return $this->resourceRules(['required']);
    }

    protected function resourceRules(array $presence): array
    {
        return [
            'title' => [...$presence, 'string', 'max:255'],
            'file_url' => [...$presence, 'string', 'url:http,https', 'max:2048'],
            'lesson_id' => ['prohibited'],
            'course_id' => ['prohibited'],
            'created_at' => ['prohibited'],
            'updated_at' => ['prohibited'],
        ];
    }
}

<?php

namespace App\Http\Requests\Lesson;

class UpdateResourceRequest extends StoreResourceRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('resource'));
    }

    public function rules(): array
    {
        return $this->resourceRules($this->isMethod('PATCH') ? ['sometimes', 'required'] : ['required']);
    }
}

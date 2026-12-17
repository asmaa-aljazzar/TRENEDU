<?php

namespace App\Http\Requests\Catalog;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexCatalogCourseRequest extends FormRequest
{
    public function rules(): array
    {
        $priceRules = ['sometimes', 'required', 'numeric', 'decimal:0,2', 'min:0', 'max:9999999999.99'];
        $maxPriceRules = $this->filled('min_price') ? [...$priceRules, 'gte:min_price'] : $priceRules;

        return [
            'search' => ['sometimes', 'required', 'string', 'max:100'],
            'category_id' => ['sometimes', 'required', 'integer', 'min:1'],
            'instructor_id' => ['sometimes', 'required', 'integer', 'min:1'],
            'language' => ['sometimes', 'required', 'string', 'max:10', 'regex:/^[a-z]{2,3}(?:-[A-Z]{2})?$/'],
            'level' => ['sometimes', 'required', Rule::in(['beginner', 'intermediate', 'advanced', 'all_levels'])],
            'pricing' => ['sometimes', 'required', Rule::in(['free', 'paid'])],
            'min_price' => $priceRules,
            'max_price' => $maxPriceRules,
            'sort' => ['sometimes', 'required', Rule::in(['newest', 'price_asc', 'price_desc'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
        ];
    }
}

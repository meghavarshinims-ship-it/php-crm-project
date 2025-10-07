<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LotStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            "name" => ["required", "max:255"],
            "slug" => ["nullable", "alpha_dash", "max:255"],
            "color" => ["nullable", "regex:/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/"],
            "sort_order" => ["nullable", "integer", "min:0"],
            "is_active" => ["nullable", "boolean"],
            "description" => ["nullable", "string"],
        ];

        if ($this->isMethod('POST')) {
            $rules['name'][] = Rule::unique('tenant.lot_statuses', 'name')->whereNull('deleted_at');
         //   $rules['slug'][] = Rule::unique('tenant.lot_statuses', 'slug')->whereNull('deleted_at');
        }

        if ($this->isMethod('PUT')) {
            $rules['name'] = [
                'required',
                'max:255',
                Rule::unique('tenant.lot_statuses', 'name')
                    ->whereNull('deleted_at')
                    ->ignore($this->route('lot_status')->id),
            ];
           /* $rules['slug'] = [
                'required',
                'alpha_dash',
                'max:255',
                Rule::unique('tenant.lot_statuses', 'slug')
                    ->whereNull('deleted_at')
                    ->ignore($this->route('lot_status')->id),
            ];*/
        }

        return $rules;
    }

    public function messages()
    {
        return [
            'color.regex' => 'The color must be a valid hex color code (e.g., #FFFFFF or #FFF).',
            'slug.alpha_dash' => 'The slug may only contain letters, numbers, dashes, and underscores.',
        ];
    }

    public function prepareForValidation()
    {
        if ($this->isMethod('POST') && !$this->has('slug')) {
            $this->merge([
                'slug' => str($this->name)->slug()->value()
            ]);
        }
    }
}
<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class HomeDesignStoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            "title" => [
                "required",
                Rule::unique("tenant.home_design_stories", "title")->whereNull("deleted_at"),
            ],
            "content" => ["nullable", "string"],
        ];

        if ($this->isMethod('PUT')) {
            $rules['title'] = [
                "required",
                Rule::unique("tenant.home_design_stories", "title")
                    ->ignore($this->route('home_design_story')->id)
                    ->whereNull("deleted_at"),
            ];
        }

        return $rules;
    }
}

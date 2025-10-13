<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class HomeDesignStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            "name" => [
                "required",
                "string",
                Rule::unique("tenant.home_design_status", "name")->whereNull("deleted_at"),
            ],
        ];

        if ($this->isMethod('PUT')) {
            $rules['name'] = [
                "required",
                "string",
                Rule::unique("tenant.home_design_status", "name")
                    ->ignore($this->route('home_designs_status')->id)
                    ->whereNull("deleted_at"),
            ];
        }

        return $rules;
    }
}

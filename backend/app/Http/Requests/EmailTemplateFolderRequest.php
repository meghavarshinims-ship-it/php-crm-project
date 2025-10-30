<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class EmailTemplateFolderRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $rules = [
            "name" => [
                "required",
                "max:150",
                Rule::unique("tenant.email_template_folders", "name"),
            ],
        ];

        if ($this->isMethod('PUT')) {
            $rules['name'] = [
                "required",
                Rule::unique("tenant.email_template_folders", "name")
                    ->ignore($this->route('email_template_folder')->id),
            ];
        }

        return $rules;
    }

    public function getEmaiLtemplateFolderPayload()
    {
        $user = $this->user();

        return collect($this->validated())
            ->merge([
                "created_by" => $user ? $user->id : null,
            ])
            ->toArray();
    }
}

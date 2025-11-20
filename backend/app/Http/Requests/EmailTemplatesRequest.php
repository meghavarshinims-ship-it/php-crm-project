<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

class EmailTemplatesRequest extends FormRequest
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
                Rule::unique("tenant.email_templates", "name")
                    ->where("email_template_folder_id", $this->email_template_folder_id),
            ],
            'subject' => [
                "required", 
                "string"
            ],
            'html_content' => [
                "required", 
                "string"
            ],
            "email_template_folder_id" => [
                "required", 
                Rule::exists("tenant.email_template_folders", "id")
            ],
            "category" => [
                "nullable",
                "string"
            ],
        ];

        if ($this->isMethod('POST')) {
            $rules['attachments.*'] = [
                "nullable",
                "file",
                'max:4096'
            ];
        }

        if ($this->isMethod('PUT')) {
            $rules['name'] = [
                "required",
                Rule::unique("tenant.email_templates", "name")
                    ->where("email_template_folder_id", $this->email_template_folder_id)
                    ->ignore($this->route('email_template')->id),
            ];
        }

        return $rules;
    }

    public function getEmaiLtemplatePayload()
    {
        $user = $this->user();

        return collect($this->validated())
            ->except([
                "attachments"
            ])
            ->merge([
                "category" => $this->category ?? 'Default',
                "created_by" => $user ? $user->id : null,
            ])
            ->toArray();
    }
}

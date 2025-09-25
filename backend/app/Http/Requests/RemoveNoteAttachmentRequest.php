<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RemoveNoteAttachmentRequest extends FormRequest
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
        $note = $this->route("note");

        return [
            "media_id" => [
                "required",
                Rule::exists("tenant.media", "id")
                    ->where("model_type", get_class($note))
                    ->where("model_id", $note->id)
            ]
        ];
    }
}

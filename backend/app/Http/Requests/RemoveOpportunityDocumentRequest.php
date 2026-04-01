<?php

namespace App\Http\Requests;

use App\Models\Tenant\Opportunity;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RemoveOpportunityDocumentRequest extends FormRequest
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
        $opportunity = $this->route("opportunity");

        return [
            "media_id" => [
                "required",
                Rule::exists("tenant.media", "id")
                    ->where("model_type", get_class($opportunity))
                    ->where("model_id", $opportunity->id)
            ]
        ];
    }
}

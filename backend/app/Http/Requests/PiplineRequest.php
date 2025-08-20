<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PiplineRequest extends FormRequest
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
                Rule::unique("tenant.piplines", "name")->whereNull("deleted_at"),
            ],

            "stages" => ["nullable", "array"],
            "stages.*" => ["nullable"]
        ];

        if ($this->isMethod('PUT')) {
            $rules['name'] = [
                'required',
                Rule::unique('tenant.piplines')
                    ->whereNull("deleted_at")
                    ->ignore($this->route('pipline')->id),
            ];
            
            // if ($this->stages) {
            //     foreach ($this->stages as $index => $stage) {
            //         $rules["stages.$index.name"] = [
            //             "required",
            //             Rule::unique("tenant.opportunity_stages", "name")
            //                 ->whereNull("deleted_at")
            //                 ->ignore($stage['id'] ?? null),
            //         ];
            //     }
            // }
        }

        return $rules;
    }

    public function getPiplinePayload()
    {
        return collect($this->validated())
            ->except([
                "stages"
            ])
            ->toArray();
    }
}

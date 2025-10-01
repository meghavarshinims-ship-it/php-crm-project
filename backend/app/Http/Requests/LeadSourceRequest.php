<?php
namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Models\Tenant\LeadSource;

class LeadSourceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $id = $this->route('lead_source')?->id ?? null;
        // dd($id);
        return [    
            'name' => [
                'required',
                'string',
                Rule::unique('tenant.lead_sources', 'name')->ignore($id)->whereNull('deleted_at'),
            ],
            'description' => 'nullable|string',
            'status'      => 'in:active,inactive',
        ];
    }
}

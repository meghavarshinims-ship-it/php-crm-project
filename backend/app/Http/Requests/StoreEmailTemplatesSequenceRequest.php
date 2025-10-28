<?php
 
namespace App\Http\Requests;
 
use Illuminate\Foundation\Http\FormRequest;
 
class StoreEmailTemplatesSequenceRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true; // ✅ Allow for now; handle auth in middleware if needed
    }
 
    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        return [
            'template_name' => 'required|string|max:255',
            'folder'        => 'nullable|string|max:100',
            'subject'       => 'required|string|max:255',
            'content'       => 'nullable|string',
        ];
    }
}
 
 
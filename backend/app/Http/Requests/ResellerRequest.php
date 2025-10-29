<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ResellerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Adjust if using authorization logic
    }

    public function rules(): array
    {
        $id = $this->route('id'); // for update case

        return [
            'name' => 'required|string|max:255',
            'contact_person' => 'nullable|string|max:255',
            'phone_number' => 'nullable|string|max:20',
            'email' => 'required|email|unique:resellers,email,' . $id,
            'reseller_logo' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
        ];
    }
}

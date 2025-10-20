<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class NotificationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'type' => 'nullable|in:email,in_app,sms,system',
            'related_model' => 'nullable|string|max:255',
            'related_model_id' => 'nullable|integer',
            'created_by_user_id' => 'nullable|exists:users,id',
            'assigned_to_user_id' => 'nullable|exists:users,id',
            'is_read' => 'boolean',
            'is_updated' => 'boolean',
            'is_deleted' => 'boolean',
            'is_email_sent' => 'boolean',
            'is_active' => 'boolean',
        ];
    }
}

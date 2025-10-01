<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SendQmiEmailRequest extends FormRequest
{
    public function rules()
    {
        return [
            'to_email' => 'required|email',
            'subject' => 'required|string|max:255',
            'message' => 'required|string',
            'qmi_lot_id' => 'required|integer', // Remove exists validation
        ];
    }

    public function messages()
    {
        return [
            'to_email.required' => 'Recipient email is required',
            'to_email.email' => 'Please enter a valid email address',
            'subject.required' => 'Email subject is required',
            'message.required' => 'Email message is required',
            'qmi_lot_id.required' => 'QMI lot ID is required',
        ];
    }
}

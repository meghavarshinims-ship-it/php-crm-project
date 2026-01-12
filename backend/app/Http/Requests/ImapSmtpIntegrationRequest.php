<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ImapSmtpIntegrationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'mail_host'         => 'required|string|max:191',
            'mail_port'         => 'required|integer',
            'mail_username'     => 'required|string|max:191',
            'mail_password'     => 'required|string|max:500',
            'mail_from_address' => 'required|email|max:191',
            'mail_from_name'    => 'required|string|max:255',
            'mail_encryption'   => 'required|string|in:ssl,tls,none',
            
            'imap_host'         => 'required|string|max:191',
            'imap_port'         => 'required|integer',
            'imap_username'     => 'required|string|max:191',
            'imap_password'     => 'required|string|max:500',
            'imap_encryption'   => 'required|string|in:ssl,tls,none',
            
            'use_same_login'    => 'required|boolean',
            'status'            => 'nullable|string|in:active,inactive',
        ];
    }

    public function messages(): array
    {
        return [
            'mail_host.required' => 'SMTP Host is required.',
            'mail_port.required' => 'SMTP Port is required.',
            'mail_username.required' => 'SMTP Username is required.',
            'mail_password.required' => 'SMTP Password is required.',
            'mail_from_address.required' => 'From email address is required.',
            'imap_host.required' => 'IMAP Host is required.',
            'imap_port.required' => 'IMAP Port is required.',
            'imap_username.required' => 'IMAP Username is required.',
            'imap_password.required' => 'IMAP Password is required.',
        ];
    }

    protected function failedValidation(\Illuminate\Contracts\Validation\Validator $validator)
    {
        throw new \Illuminate\Http\Exceptions\HttpResponseException(
            response()->json([
                'success' => false,
                'status_code' => 422,
                'message' => 'Validation failed.',
                'errors' => $validator->errors(),
            ], 422)
        );
    }
}

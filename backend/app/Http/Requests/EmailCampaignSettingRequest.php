<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class EmailCampaignSettingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [

            'workspace_id'   => 'nullable|integer',

            'provider' => 'required|in:google_workspace,gmail_personal,microsoft_365,custom',
            'email'    => 'required|email|max:191',

            'mail_mailer'       => 'nullable|string|max:191',
            'mail_scheme'       => 'nullable|string|max:191',
            'mail_host'         => 'required_if:provider,gmail_personal,custom|string|max:191',
            'mail_port'         => 'required_if:provider,gmail_personal,custom|integer',
            'mail_username'     => 'required_if:provider,gmail_personal,custom|string|max:191',
            'mail_password'     => 'required_if:provider,gmail_personal,custom|string|max:500',
            'mail_from_address' => 'required_if:provider,gmail_personal,custom|email|max:191',
            'mail_from_name'    => 'nullable|string|max:255',
            'mail_support_address'  => 'nullable|email|max:191',
            'mail_no_reply_address' => 'nullable|email|max:191',

            'access_token'     => 'required_if:provider,google_workspace,microsoft_365|string',
            'refresh_token'    => 'required_if:provider,google_workspace,microsoft_365|string',
            'token_expires_at' => 'required_if:provider,google_workspace,microsoft_365|date',
            'scopes'           => 'required_if:provider,microsoft_365|string',
            'token_id'         => 'nullable|string',

            'publish_at' => 'nullable|boolean',
            'status'     => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [

            'provider.required' => 'Provider is required.',
            'provider.in' => 'Provider must be google_workspace, gmail_personal, microsoft_365 or custom.',

            'email.required' => 'Email is required.',
            'email.email' => 'Please enter a valid email address.',

            'mail_host.required_if' => 'SMTP Host is required for Gmail or Custom provider.',
            'mail_port.required_if' => 'SMTP Port is required for Gmail or Custom provider.',
            'mail_username.required_if' => 'Mail Username is required for Gmail or Custom provider.',
            'mail_password.required_if' => 'Mail Password / App Password is required.',
            'mail_from_address.required_if' => 'From email address is required for SMTP providers.',

            'access_token.required_if' => 'Access token is required for Google Workspace and Microsoft 365.',
            'refresh_token.required_if' => 'Refresh token is required for Google Workspace and Microsoft 365.',
            'token_expires_at.required_if' => 'Expiry time is required for OAuth based providers.',
            'scopes.required_if' => 'Scopes are required for Microsoft 365 OAuth.',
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

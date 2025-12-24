<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class  WorkspaceIntegrationRequest extends FormRequest
{
    /**
     * Can user use this request?
     */
    public function authorize(): bool
    {
        return true; // Allow all authenticated users
    }

    /**
     * Validation Rules
     */
    public function rules(): array
    {
        return [
            'provider'      => 'required|in:google,microsoft',
            'email'         => 'required|email|max:191',
            'client_id'     => 'required_without:access_token|string|max:255',
            'client_secret' => 'required_without:access_token|string|max:255',
            'redirect_uri'  => 'required_without:access_token|url|max:255',
            'tenant_id'     => 'nullable|required_if:provider,microsoft|string|max:255',
            'access_token'  => 'nullable|string',
            'refresh_token' => 'nullable|string',
            'expires_in'    => 'nullable|integer|min:1',
        ];
    }

    /**
     * Custom Messages
     */
    public function messages(): array
    {
        return [

            'provider.required' => 'Provider is required.',
            'provider.in'       => 'Provider must be google or microsoft.',

            'email.required' => 'Email is required.',
            'email.email'    => 'Enter a valid email address.',

            'client_id.required_without'     => 'Client ID is required when access token is not provided.',
            'client_secret.required_without' => 'Client Secret is required when access token is not provided.',
            'redirect_uri.required_without'  => 'Redirect URI is required when access token is not provided.',

            'tenant_id.required_if' => 'Tenant ID is required for Microsoft.',

            'redirect_uri.url' => 'Redirect URL must be a valid link.',

            'expires_in.integer' => 'Token expiry must be a valid number.',
            'expires_in.min'     => 'Expiry time must be greater than 0.',
        ];
    }

    /**
     * Override failed validation response
     */
    protected function failedValidation(\Illuminate\Contracts\Validation\Validator $validator)
    {
        throw new \Illuminate\Http\Exceptions\HttpResponseException(response()->json([
            'success' => false,
            'message' => 'Validation failed.',
            'errors'  => $validator->errors(),
        ], 422));
    }
}

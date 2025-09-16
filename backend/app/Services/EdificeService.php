<?php

namespace App\Services;

use App\Models\Tenant\Integration;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class EdificeService
{
    //private const EDIFICE_API_URL = 'https://beta.edificecms.com/ajax/ajax-auth.php'; //live url
    private const EDIFICE_API_URL = 'https://betaapp.edificecms.net/ajax/ajax-auth.php'; // dev url

    public function createAccount(array $accountData): array
    {
        try {
            // Check if account already exists
            if (Integration::isEdificeAccountCreated()) {
                return [
                    'success' => false,
                    'message' => 'Edifice account already exists',
                    'data' => [
                        'status' => Integration::getEdificeAccountStatus(),
                        'credentials' => Integration::getEdificeCredentials()
                    ]
                ];
            }

            // Prepare payload for Edifice API
            $payload = [
                'companyName' => $accountData['company_name'],
                'name' => $accountData['name'],
                'email' => $accountData['email'],
                'countryCode' => $accountData['country_code'],
                'phone' => $accountData['phone'],
                'password' => $accountData['password'],
                'submit' => 'Signup'

            ];

            Log::info('Creating Edifice account', [
                'email' => $accountData['email'],
                'company_name' => $accountData['company_name']
            ]);

            // Set initial status as pending
            Integration::setValue(Integration::PROVIDER_EDIFICE, 'account_status', 'pending');

            // Make API call to Edifice
            $response = Http::asForm()->post(self::EDIFICE_API_URL, $payload);

            if (!$response->successful()) {
                // Set status as failed
                Integration::setValue(Integration::PROVIDER_EDIFICE, 'account_status', 'failed');
                Integration::setValue(Integration::PROVIDER_EDIFICE, 'error_message', $response->body());

                throw new \Exception('Failed to create Edifice account: ' . $response->body());
            }

            $edificeResponse = $response->json();

            // Check Edifice response for error
            if (isset($edificeResponse['Error']) && $edificeResponse['Error'] === true) {
                // Do not insert into our system
                Integration::setValue(Integration::PROVIDER_EDIFICE, 'account_status', 'failed');
                Integration::setValue(Integration::PROVIDER_EDIFICE, 'error_message', $edificeResponse['Msg'] ?? 'Unknown error');
                return [
                    'success' => false,
                    'message' => 'Failed to create Edifice account',
                    'error' => $edificeResponse['Msg'] ?? 'Unknown error',
                    'edifice_response' => $edificeResponse
                ];
            }

            // Save credentials in integrations table
            $credentials = [
                'company_name' => $accountData['company_name'],
                'name' => $accountData['name'],
                'email' => $accountData['email'],
                'country_code' => $accountData['country_code'],
                'phone' => $accountData['phone'],
                'account_status' => 'created',
                'external_id' => $edificeResponse['account_id'] ?? 0,
                'created_at' => now()->toISOString(),
                'edifice_response' => json_encode($edificeResponse),
            ];

            Integration::setEdificeCredentials($credentials);

            Log::info('Edifice account created successfully', [
                'email' => $accountData['email'],
                'external_id' => $edificeResponse['account_id'] ?? null
            ]);

            return [
                'success' => true,
                'message' => 'Edifice account created successfully',
                'data' => [
                    'status' => 'created',
                    'external_id' => $edificeResponse['account_id'] ?? null,
                    'edifice_response' => $edificeResponse,
                ]
            ];
        } catch (\Exception $e) {
            Log::error('Failed to create Edifice account', [
                'error' => $e->getMessage(),
                'email' => $accountData['email'] ?? null,
            ]);

            // Set status as failed
            Integration::setValue(Integration::PROVIDER_EDIFICE, 'account_status', 'failed');
            Integration::setValue(Integration::PROVIDER_EDIFICE, 'error_message', $e->getMessage());

            return [
                'success' => false,
                'message' => 'Failed to create Edifice account',
                'error' => $e->getMessage(),
            ];
        }
    }

    public function getAccountStatus(): array
    {
        $status = Integration::getEdificeAccountStatus();

        if (!$status) {
            return [
                'exists' => false,
                'status' => null,
                'message' => 'No Edifice account found'
            ];
        }

        $credentials = Integration::getEdificeCredentials();

        return [
            'exists' => true,
            'status' => $status,
            'message' => $this->getStatusMessage($status),
            'data' => [
                'company_name' => $credentials['company_name'] ?? null,
                'name' => $credentials['name'] ?? null,
                'email' => $credentials['email'] ?? null,
                'external_id' => $credentials['external_id'] ?? null,
                'created_at' => $credentials['created_at'] ?? null,
                'error_message' => $credentials['error_message'] ?? null,
            ]
        ];
    }

    private function getStatusMessage(string $status): string
    {
        return match ($status) {
            'pending' => 'Account creation is in progress',
            'created' => 'Account created successfully',
            'failed' => 'Account creation failed',
            default => 'Unknown status'
        };
    }
}

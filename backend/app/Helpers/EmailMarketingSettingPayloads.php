<?php

namespace App\Helpers;

/**
 * EmailMarketingSettingPayloads
 * 
 * Provides sample payloads and payload structure for EmailMarketingSettings API
 */
class EmailMarketingSettingPayloads
{
    /**
     * Get sample CREATE payload
     */
    public static function sampleCreatePayload(): array
    {
        return [
            'email_marketing_id' => 5,
            'esp_provider' => 'SendGrid',
            'credentials' => [
                'api_key' => 'SG.xxx',
                'webhook_url' => 'https://example.com/webhook'
            ],
            'sending_email_accounts_tags' => ['account1', 'account2'],
            'lead_prioritization' => 50,
            'variation_selection_mode' => 'match_initial',
            'esp_matching' => false,
            'opportunity_value' => 100.00,
            'stop_on_reply' => true,
            'continue_on_ooo' => true,
            'stop_domain_on_reply' => false,
            'open_tracking' => true,
            'unsubscribe_link' => true,
            'send_as_plain_text' => false,
            'send_to_risky' => false,
            'auto_pause_bounce' => false,
            'bounce_pause_threshold' => null,
            'fallback_deleted' => false,
            'fallback_errored' => false
        ];
    }

    /**
     * Get sample UPDATE payload (partial)
     */
    public static function sampleUpdatePayload(): array
    {
        return [
            'esp_provider' => 'Mailgun',
            'lead_prioritization' => 75,
            'open_tracking' => false,
            'unsubscribe_link' => false,
            'auto_pause_bounce' => true,
            'bounce_pause_threshold' => 5.00
        ];
    }

    /**
     * Get sample response payload
     */
    public static function sampleResponsePayload(): array
    {
        return [
            'success' => true,
            'message' => 'Email marketing setting created successfully',
            'data' => [
                'id' => 1,
                'email_marketing_id' => 5,
                'esp_provider' => 'SendGrid',
                'credentials' => [
                    'api_key' => 'SG.xxx',
                    'webhook_url' => 'https://example.com/webhook'
                ],
                'sending_email_accounts_tags' => ['account1', 'account2'],
                'lead_prioritization' => 50,
                'variation_selection_mode' => 'match_initial',
                'esp_matching' => false,
                'opportunity_value' => '100.00',
                'stop_on_reply' => true,
                'continue_on_ooo' => true,
                'stop_domain_on_reply' => false,
                'open_tracking' => true,
                'unsubscribe_link' => true,
                'send_as_plain_text' => false,
                'send_to_risky' => false,
                'auto_pause_bounce' => false,
                'bounce_pause_threshold' => null,
                'fallback_deleted' => false,
                'fallback_errored' => false,
                'created_at' => '2026-01-22T12:00:00.000000Z',
                'updated_at' => '2026-01-22T12:00:00.000000Z'
            ]
        ];
    }

    /**
     * Get sample list response payload
     */
    public static function sampleListResponsePayload(): array
    {
        return [
            'success' => true,
            'data' => [
                [
                    'id' => 1,
                    'email_marketing_id' => 5,
                    'esp_provider' => 'SendGrid',
                    'lead_prioritization' => 50,
                    'variation_selection_mode' => 'match_initial',
                    'esp_matching' => false,
                    'created_at' => '2026-01-22T12:00:00.000000Z',
                    'updated_at' => '2026-01-22T12:00:00.000000Z'
                ],
                [
                    'id' => 2,
                    'email_marketing_id' => 6,
                    'esp_provider' => 'Mailgun',
                    'lead_prioritization' => 75,
                    'variation_selection_mode' => 'round_robin',
                    'esp_matching' => true,
                    'created_at' => '2026-01-21T10:30:00.000000Z',
                    'updated_at' => '2026-01-21T10:30:00.000000Z'
                ]
            ],
            'pagination' => [
                'total' => 50,
                'per_page' => 15,
                'current_page' => 1,
                'last_page' => 4,
                'from' => 1,
                'to' => 15
            ]
        ];
    }

    /**
     * Get sample error response payload
     */
    public static function sampleErrorPayload(): array
    {
        return [
            'success' => false,
            'message' => 'Failed to create email marketing setting',
            'error' => 'Exception message details'
        ];
    }

    /**
     * Get sample validation error payload
     */
    public static function sampleValidationErrorPayload(): array
    {
        return [
            'message' => 'The given data was invalid.',
            'errors' => [
                'email_marketing_id' => [
                    'The selected email marketing campaign does not exist'
                ],
                'lead_prioritization' => [
                    'Lead prioritization must be between 0 and 100'
                ],
                'variation_selection_mode' => [
                    'Variation selection mode must be either match_initial or round_robin'
                ]
            ]
        ];
    }

    /**
     * Get field descriptions
     */
    public static function fieldDescriptions(): array
    {
        return [
            'email_marketing_id' => 'Foreign key reference to email_marketing table (required)',
            'esp_provider' => 'Email Service Provider type like SendGrid, Mailgun, AWS SES (optional)',
            'credentials' => 'JSON credentials for the ESP, typically includes API keys (optional)',
            'sending_email_accounts_tags' => 'JSON array of email account tags/labels (optional)',
            'lead_prioritization' => 'Priority level 0-100, 0=new leads, 100=follow-ups (required)',
            'variation_selection_mode' => 'How to select variations: match_initial or round_robin (required)',
            'esp_matching' => 'Enable ESP matching for load balancing (required boolean)',
            'opportunity_value' => 'Monetary value of opportunity in decimal format (optional)',
            'stop_on_reply' => 'Stop campaign when recipient replies (required boolean)',
            'continue_on_ooo' => 'Continue sending if out-of-office detected (required boolean)',
            'stop_domain_on_reply' => 'Stop entire domain if any reply received (required boolean)',
            'open_tracking' => 'Enable email open tracking (required boolean)',
            'unsubscribe_link' => 'Include unsubscribe link in emails (required boolean)',
            'send_as_plain_text' => 'Send emails as plain text instead of HTML (required boolean)',
            'send_to_risky' => 'Allow sending to risky email addresses (required boolean)',
            'auto_pause_bounce' => 'Auto pause on bounce rate threshold (required boolean)',
            'bounce_pause_threshold' => 'Bounce rate percentage to trigger pause (optional, 0-100)',
            'fallback_deleted' => 'Fallback behavior for deleted contacts (required boolean)',
            'fallback_errored' => 'Fallback behavior for errored contacts (required boolean)'
        ];
    }
}

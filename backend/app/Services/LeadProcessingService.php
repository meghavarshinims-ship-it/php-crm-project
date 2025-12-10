<?php
namespace App\Services;

use App\Models\Tenant\WebhookLead;
use App\Models\Tenant\Contact;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class LeadProcessingService
{
    protected $maxAttempts = 3;
    protected $batchSize = 50;

    public function processUnprocessedLeads()
    {
        $webhookLeads = WebhookLead::readyForProcessing()
            ->where('processing_attempts', '<', $this->maxAttempts)
            ->orderBy('created_at', 'asc')
            ->limit($this->batchSize)
            ->get();

        $results = [
            'processed' => 0,
            'failed' => 0,
            'retried' => 0,
            'total' => count($webhookLeads)
        ];

        foreach ($webhookLeads as $webhookLead) {
            try {
                DB::beginTransaction();

                $processor = $this->getProcessor($webhookLead->source);
                $contact = $processor->process($webhookLead->lead_data);
                
                if ($contact) {
                    $webhookLead->markAsProcessed("Successfully processed to contact ID: {$contact->id}");
                    $results['processed']++;
                    
                    Log::info("Lead processed successfully", [
                        'webhook_id' => $webhookLead->id,
                        'contact_id' => $contact->id,
                        'source' => $webhookLead->source
                    ]);
                } else {
                    throw new \Exception("Processor returned null for source: {$webhookLead->source}");
                }

                DB::commit();

            } catch (\Exception $e) {
                DB::rollBack();
                
                $this->handleProcessingError($webhookLead, $e, $results);
            }
        }

        Log::info("Lead processing batch completed", $results);
        return $results;
    }

    protected function handleProcessingError(WebhookLead $webhookLead, \Exception $e, array &$results)
    {
        $errorMessage = $e->getMessage();
        
        if ($webhookLead->processing_attempts < $this->maxAttempts - 1) {
            // Retry with exponential backoff
            $retryAfter = pow(2, $webhookLead->processing_attempts) * 5; // 5, 10, 20 minutes
            $webhookLead->markForRetry($errorMessage, $retryAfter);
            $results['retried']++;
            
            Log::warning("Lead processing failed, scheduled for retry", [
                'webhook_id' => $webhookLead->id,
                'attempt' => $webhookLead->processing_attempts,
                'retry_after' => $retryAfter,
                'error' => $errorMessage
            ]);
        } else {
            // Final failure
            $webhookLead->markAsFailed($errorMessage);
            $results['failed']++;
            
            Log::error("Lead processing failed permanently", [
                'webhook_id' => $webhookLead->id,
                'error' => $errorMessage,
                'source' => $webhookLead->source
            ]);
        }
    }

    protected function getProcessor(string $source)
    {
        return match($source) {
            'facebook' => new Processors\FacebookLeadProcessor(),
            'google_ads' => new Processors\GoogleAdsLeadProcessor(),
            'linkedin' => new Processors\LinkedInLeadProcessor(),
            'twitter' => new Processors\TwitterLeadProcessor(),
            'instagram' => new Processors\InstagramLeadProcessor(),
            'typeform' => new Processors\TypeformProcessor(),
            'calendly' => new Processors\CalendlyProcessor(),
            'hubspot' => new Processors\HubSpotProcessor(),
            'website_form' => new Processors\GenericFormProcessor(),
            'landing_page' => new Processors\GenericFormProcessor(),
            // 'tiktok' => new Processors\TikTokLeadProcessor(),
            // 'pinterest' => new Processors\PinterestLeadProcessor(),
            // 'reddit' => new Processors\RedditLeadProcessor(),
            // 'quora' => new Processors\QuoraLeadProcessor(),
            // 'bing_ads' => new Processors\BingAdsLeadProcessor(),
            // 'youtube' => new Processors\YouTubeLeadProcessor(),
            // 'hubspot' => new Processors\HubSpotLeadProcessor(),
            // 'salesforce' => new Processors\SalesforceLeadProcessor(),
            // 'zapier', 'make' => new Processors\AutomationPlatformProcessor(),
            // 'zoho' => new Processors\ZohoLeadProcessor(),
            // 'activecampaign' => new Processors\ActiveCampaignLeadProcessor(),
            // 'mailchimp' => new Processors\MailchimpLeadProcessor(),
            // 'sendinblue' => new Processors\SendinblueLeadProcessor(),
            // 'google_forms' => new Processors\GoogleFormsProcessor(),
            // 'typeform' => new Processors\TypeformProcessor(),
            // 'jotform' => new Processors\JotformProcessor(),
            // 'calendly' => new Processors\CalendlyProcessor(),
            // 'slack' => new Processors\SlackProcessor(),
            // 'discord' => new Processors\DiscordProcessor(),
            // 'telegram' => new Processors\TelegramProcessor(),
            // 'whatsapp_business' => new Processors\WhatsAppBusinessProcessor(),
            // 'crms' => new Processors\GenericCRMProcessor(),
            // 'landing_pages' => new Processors\LandingPageProcessor(),
            // 'custom_api' => new Processors\CustomAPIProcessor(),
            default => new Processors\GenericFormProcessor(),
        };
    }
}
<?php

namespace App\Services;

use App\Models\Tenant\EmailCampaign;
use App\Models\Tenant\EmailCampaignRecipient;
use App\Models\Tenant\EmailStatistic;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
use App\Models\Company;
use App\Mail\CampaignMail;


class EmailService
{

    public function __construct() {}

    public function sendCampaign(EmailCampaign $campaign): void
    {
        $campaign->update(['status' => 'sending']);

        $recipients = $campaign->recipients()->where('status', 'pending')->get();
        $template = $campaign->template;

        foreach ($recipients as $recipient) {
            try {
                $this->sendEmailToRecipient($campaign, $recipient, $template);
                $recipient->update([
                    'status' => 'sent',
                    'sent_at' => now()
                ]);
            } catch (\Exception $e) {
                Log::error("Failed to send email to {$recipient->email}: " . $e->getMessage());
                $recipient->update([
                    'status' => 'bounced',
                    'bounce_reason' => $e->getMessage(),
                    'bounced_at' => now()
                ]);
            }
        }

        $campaign->update([
            'status' => 'sent',
            'sent_at' => now()
        ]);

        $this->updateCampaignSentStats($campaign);
    }
    private function updateCampaignSentStats(EmailCampaign $campaign): void
    {
        $sentCount = $campaign->recipients()->where('status', 'sent')->count();
        $bouncedCount = $campaign->recipients()->where('status', 'bounced')->count();
        
        $this->updateDailyStats($campaign->id, 'sent', $sentCount);
        $this->updateDailyStats($campaign->id, 'bounced', $bouncedCount);
        
    }

    protected function sendEmailToRecipient(EmailCampaign $campaign, EmailCampaignRecipient $recipient, $template): void
    {
        $contact = $recipient->contact;

        // Prepare template data
        $templateData = [
            'name' => $contact->name ?? $contact->first_name . ' ' . $contact->last_name,
            'email' => $contact->email,
            'company' => $contact->company ?? '',
            'unsubscribe_url' => route('email.unsubscribe', ['recipient' => $recipient->id]),
            'track_open_url' => route('email.track.open', ['recipient' => $recipient->id]),
        ];

        // Render template content
        $htmlContent = $template->renderTemplate($templateData,$recipient->id);
        $subject = $campaign->subject;

        // Add tracking pixel for opens
        //$trackingPixel = '<img src="' . $templateData['track_open_url'] . '" width="1" height="1" alt="" />';
        //$htmlContent .= $trackingPixel;

        //send email
        $email = $recipient->email;
        $email = 'nirmalg@skadits.com';

        $mail = new CampaignMail(
            $htmlContent,
            $template->text_content,
            $subject,
            $campaign->id,
            $recipient->id
        );

        Mail::to($email, $templateData['name'])->send($mail);

        $recipient->update(['status' => 'sent']);

        // Store message ID for webhook tracking
        $messageId = 'msg_' . $campaign->id . '_' . $recipient->id . '_' . time() . '_' . uniqid();
        
        $recipient->update([
            'status' => 'sent',
            'message_id' => $messageId,
            'sent_at' => now()
        ]);
    }

    public function trackEmailOpen(EmailCampaignRecipient $recipient): void
    {
      
        if ($recipient->status !== 'opened') {
            $recipient->update(['status' => 'opened', 'opened_at' => now()]);

            // Update daily stats
            $this->updateDailyStats($recipient->campaign_id, 'opened');

            //$campaign = $recipient->campaign;
            //$campaign->increment('opened_count');
        }
    }

    public function trackEmailClick(EmailCampaignRecipient $recipient): void
    {
        $recipient->update(['status' => 'clicked', 'clicked_at' => now()]);


        // Update daily stats
        $this->updateDailyStats($recipient->campaign_id, 'clicked');
    }

    public function trackEmailDelivery(EmailCampaignRecipient $recipient): void
    {
        $recipient->update(['status' => 'delivered']);

        // Update daily stats
        $this->updateDailyStats($recipient->campaign_id, 'delivered');
    }

    public function trackEmailBounce(EmailCampaignRecipient $recipient): void
    {
        $recipient->update(['status' => 'bounced', 'bounced_at' => now()]);

        // Update daily stats
        $this->updateDailyStats($recipient->campaign_id, 'bounced');
    }
    public function trackEmailUnsubscribe(EmailCampaignRecipient $recipient): void
    {
        $recipient->update([
            'status' => 'unsubscribed', 
            'unsubscribed_at' => now()
        ]);

        // Update daily stats
        $this->updateDailyStats($recipient->campaign_id, 'unsubscribed');
        
        Log::info("Email unsubscribe tracked for recipient: {$recipient->id}");
    }


    public function handleWebhook(array $data): void
    {
        foreach ($data as $event) {
            $this->processWebhookEvent($event);
        }
    }

    protected function processWebhookEvent(array $event): void
    {
        $messageId = $event['sg_message_id'] ?? $event['message_id'] ?? null;
        $eventType = $event['event'] ?? null;
        $timestamp = $event['timestamp'] ?? time();

        if (!$messageId || !$eventType) {
            Log::warning('Webhook event missing required fields', $event);
            return;
        }

        $recipient = EmailCampaignRecipient::where('message_id', $messageId)->first();
        if (!$recipient) {
            Log::warning("Recipient not found for message ID: {$messageId}");
            return;
        }

        // Prevent duplicate processing
        $eventKey = $eventType . '_' . $timestamp;
        $existingEvents = $recipient->tracking_data['processed_events'] ?? [];
        if (in_array($eventKey, $existingEvents)) {
            return; // Event already processed
        }

        $eventTime = Carbon::createFromTimestamp($timestamp);

        switch ($eventType) {
            case 'delivered':
                $recipient->update([
                    'status' => 'delivered',
                    'delivered_at' => $eventTime
                ]);
                $this->updateDailyStats($recipient->campaign_id, 'delivered');
                break;

            case 'open':
                if (!$recipient->opened_at) {
                    $recipient->update([
                        'status' => 'opened',
                        'opened_at' => $eventTime
                    ]);
                    $this->updateDailyStats($recipient->campaign_id, 'opened');
                }
                break;

            case 'click':
                $recipient->update([
                    'status' => 'clicked',
                    'clicked_at' => $eventTime
                ]);
                $this->updateDailyStats($recipient->campaign_id, 'clicked');
                break;

            case 'bounce':
                $recipient->update([
                    'status' => 'bounced',
                    'bounced_at' => $eventTime,
                    'bounce_reason' => $event['reason'] ?? 'Unknown'
                ]);
                $this->updateDailyStats($recipient->campaign_id, 'bounced');
                break;

            case 'spamreport':
                $recipient->update([
                    'status' => 'complained',
                    'complained_at' => $eventTime
                ]);
                break;

            case 'unsubscribe':
                $recipient->update([
                    'status' => 'unsubscribed',
                    'unsubscribed_at' => $eventTime
                ]);
                break;

            default:
                Log::info("Unhandled webhook event type: {$eventType}");
                return;
        }

        // Mark event as processed
        $existingEvents[] = $eventKey;
        $trackingData = $recipient->tracking_data ?? [];
        $trackingData['processed_events'] = $existingEvents;
        $recipient->update(['tracking_data' => $trackingData]);

        Log::info("Processed webhook event: {$eventType} for recipient {$recipient->id}");
    }

    
    private function updateDailyStats(int $campaignId, string $event, int $count = 1): void
    {
        $today = now()->format('Y-m-d');

        $stat = EmailStatistic::firstOrCreate([
            'campaign_id' => $campaignId,
            'date' => $today
        ], [
            'sent_count' => 0,
            'delivered_count' => 0,
            'opened_count' => 0,
            'clicked_count' => 0,
            'bounced_count' => 0
        ]);

        switch ($event) {
            case 'sent':
                $stat->increment('sent_count', $count);
                break;
            case 'delivered':
                $stat->increment('delivered_count', $count);
                break;
            case 'opened':
                $stat->increment('opened_count', $count);
                break;
            case 'clicked':
                $stat->increment('clicked_count', $count);
                break;
            case 'bounced':
                $stat->increment('bounced_count', $count);
                break;
            case 'unsubscribed': 
                $stat->increment('unsubscribed_count', $count);
                break;
        }
    }
    public static function canSend(Company $company, string $type = 'system'): bool
    {
        // 1. Check global unsubscribe
        if ($company->isUnsubscribed()) {
            Log::info("Email blocked: Company {$company->id} is globally unsubscribed.");
            return false;
        }

        // 2. Check specific preference
        if (!$company->hasEmailPreference($type)) {
            Log::info("Email blocked: Company {$company->id} opted out of {$type} emails.");
            return false;
        }

        return true;
    }
	
	/**
     * Get unsubscribe URL for company (Direct Backend Route)
     */
    public static function getUnsubscribeUrl(Company $company): string
    {
        // Using config('app.url') which should point to backend in this context
        // Or if backend and frontend are separate, this might need adjustment.
        // Assuming we serve this via a dedicated route.
        return url("/unsubscribe/{$company->unsubscribe_token}");
    }

    /**
     * Get preferences URL (Frontend Route usually, but we'll make a backend view for simplicity if needed)
     * For now, pointing to frontend.
     */
    public static function getPreferencesUrl(Company $company): string
    {
        return url("/email-preferences/{$company->unsubscribe_token}");
    }
}

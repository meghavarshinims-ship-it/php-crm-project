<?php

namespace App\Services;

use App\Models\Tenant\EmailCampaign;
use App\Models\Tenant\EmailCampaignRecipient;
use App\Models\Tenant\EmailStatistic;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
use App\Mail\CampaignMail;


class EmailService
{
    
    public function __construct(){

    }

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

        $this->updateCampaignStatistics($campaign);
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
        $htmlContent = $template->renderTemplate($templateData);
        $subject = $campaign->subject;

        // Add tracking pixel for opens
        $trackingPixel = '<img src="' . $templateData['track_open_url'] . '" width="1" height="1" alt="" />';
        $htmlContent .= $trackingPixel;

        //send email
        $email = $recipient->email;
        $email = 'nirmalgoswami247@gmail.com';
        
        Mail::to($email,$templateData['name'])
        ->send(new CampaignMail(
            $htmlContent,
            $template->text_content,
            $subject,
            $campaign->id,
            $recipient->id
        ));

        $recipient->update(['status' => 'queued']);

    }

    public function trackEmailOpen(EmailCampaignRecipient $recipient): void
    {
        if (!$recipient->opened_at) {
            $recipient->update([
                'status' => 'opened',
                'opened_at' => now()
            ]);

            $this->updateCampaignStatistics($recipient->campaign);
        }
    }

    public function trackEmailClick(EmailCampaignRecipient $recipient): void
    {
        $recipient->update([
            'status' => 'clicked',
            'clicked_at' => now()
        ]);

        $this->updateCampaignStatistics($recipient->campaign);
    }

    public function handleWebhook(array $data): void
    {
        foreach ($data as $event) {
            $this->processWebhookEvent($event);
        }
    }

    protected function processWebhookEvent(array $event): void
    {
        $messageId = $event['sg_message_id'] ?? null;
        $eventType = $event['event'] ?? null;

        if (!$messageId || !$eventType) {
            return;
        }

        $recipient = EmailCampaignRecipient::where('message_id', $messageId)->first();
        if (!$recipient) {
            return;
        }

        switch ($eventType) {
            case 'delivered':
                $recipient->update([
                    'status' => 'delivered',
                    'delivered_at' => Carbon::createFromTimestamp($event['timestamp'])
                ]);
                break;

            case 'open':
                if (!$recipient->opened_at) {
                    $recipient->update([
                        'status' => 'opened',
                        'opened_at' => Carbon::createFromTimestamp($event['timestamp'])
                    ]);
                }
                break;

            case 'click':
                $recipient->update([
                    'status' => 'clicked',
                    'clicked_at' => Carbon::createFromTimestamp($event['timestamp'])
                ]);
                break;

            case 'bounce':
                $recipient->update([
                    'status' => 'bounced',
                    'bounced_at' => Carbon::createFromTimestamp($event['timestamp']),
                    'bounce_reason' => $event['reason'] ?? 'Unknown'
                ]);
                break;

            case 'spamreport':
                $recipient->update([
                    'status' => 'complained',
                    'tracking_data' => array_merge($recipient->tracking_data ?? [], ['spam_report' => $event])
                ]);
                break;

            case 'unsubscribe':
                $recipient->update([
                    'status' => 'unsubscribed',
                    'tracking_data' => array_merge($recipient->tracking_data ?? [], ['unsubscribe' => $event])
                ]);
                break;
        }

        $this->updateCampaignStatistics($recipient->campaign);
    }

    protected function updateCampaignStatistics(EmailCampaign $campaign): void
    {
        $today = Carbon::today();
        
        $statistic = EmailStatistic::firstOrCreate(
            ['campaign_id' => $campaign->id, 'date' => $today],
            ['sent_count' => 0, 'delivered_count' => 0, 'opened_count' => 0, 'clicked_count' => 0, 'bounced_count' => 0]
        );

        $recipients = $campaign->recipients;
        
        $statistic->update([
            'sent_count' => $recipients->whereNotIn('status', ['pending'])->count(),
            'delivered_count' => $recipients->whereIn('status', ['delivered', 'opened', 'clicked'])->count(),
            'opened_count' => $recipients->whereIn('status', ['opened', 'clicked'])->count(),
            'clicked_count' => $recipients->where('status', 'clicked')->count(),
            'bounced_count' => $recipients->where('status', 'bounced')->count(),
            'complained_count' => $recipients->where('status', 'complained')->count(),
            'unsubscribed_count' => $recipients->where('status', 'unsubscribed')->count(),
        ]);

        // Calculate rates
        $sent = $statistic->sent_count;
        $delivered = $statistic->delivered_count;
        $opened = $statistic->opened_count;

        $statistic->update([
            'delivery_rate' => $sent > 0 ? round(($delivered / $sent) * 100, 2) : 0,
            'open_rate' => $delivered > 0 ? round(($opened / $delivered) * 100, 2) : 0,
            'click_rate' => $opened > 0 ? round(($statistic->clicked_count / $opened) * 100, 2) : 0,
            'bounce_rate' => $sent > 0 ? round(($statistic->bounced_count / $sent) * 100, 2) : 0,
        ]);
    }
}
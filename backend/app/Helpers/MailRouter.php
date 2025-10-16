<?php

namespace App\Helpers;

use App\Models\Tenant\Integration;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Str;

class MailRouter
{
    /**
     * Send a Laravel Notification (Mail channel) through correct provider.
     */
    public static function send(string $recipientEmail, $notification): bool
    {
        // ✅ 1. SendGrid (SMTP)
        if (self::isSendGridConfigured()) {
            MailConfigHelper::applyMailConfig();
            Notification::route('mail', $recipientEmail)->notify($notification);
            return true;
        }

        // ✅ 2. Outlook (Graph API)
        if ($integration = self::getOutlookIntegration()) {
            return self::sendViaOutlookApiNotification($recipientEmail, $notification, $integration);
        }

        // ✅ 3. Gmail (Gmail API)
        if ($integration = self::getGmailIntegration()) {
            return self::sendViaGmailApiNotification($recipientEmail, $notification, $integration);
        }

        // ✅ 4. Fallback: Laravel SMTP
        Notification::route('mail', $recipientEmail)->notify($notification);
        return true;
    }

    /**
     * Send a Mailable (Mail::to) through the correct provider.
     */
    public static function sendMailable(string $recipientEmail, $mailable, array $cc = [], array $bcc = []): bool
    {
        // ✅ 1. SendGrid (SMTP)
        if (self::isSendGridConfigured()) {
            MailConfigHelper::applyMailConfig();
            Mail::to($recipientEmail)->cc($cc)->bcc($bcc)->send($mailable);
            return true;
        }

        // ✅ 2. Outlook (Graph API)
        if ($integration = self::getOutlookIntegration()) {
            return self::sendViaOutlookApiMailable($recipientEmail, $mailable, $cc, $bcc, $integration);
        }

        // ✅ 3. Gmail (Gmail API)
        if ($integration = self::getGmailIntegration()) {
            return self::sendViaGmailApiMailable($recipientEmail, $mailable, $cc, $bcc, $integration);
        }

        // ✅ 4. Fallback
        Mail::to($recipientEmail)->cc($cc)->bcc($bcc)->send($mailable);
        return true;
    }

    /* -----------------------  Provider Detection  ----------------------- */

    protected static function isSendGridConfigured(): bool
    {
        return Integration::where('provider', Integration::PROVIDER_SENDGRID)
            ->where('key', 'config')
            ->exists();
    }

    protected static function getOutlookIntegration()
    {
        return Integration::where('provider', Integration::PROVIDER_OUTLOOK)
            ->where('key', 'config')
            ->first();
    }

    protected static function getGmailIntegration()
    {
        return Integration::where('provider', Integration::PROVIDER_GMAIL)
            ->where('key', 'access_token')
            ->first();
    }

    /* -----------------------  Outlook (Graph API)  ----------------------- */

    protected static function sendViaOutlookApiNotification($recipientEmail, $notification, $integration): bool
    {
        $notifiable = new AnonymousNotifiable();
        $notifiable->route('mail', $recipientEmail);

        $mail = $notification->toMail($notifiable);
        $subject = $mail->subject ?? 'Notification';
        $html = self::renderMailMessageToHtml($mail);

        return self::sendOutlookMessage(
            $recipientEmail,
            $subject,
            $html,
            [],
            [],
            $integration
        );
    }

    protected static function sendViaOutlookApiMailable($recipientEmail, $mailable, $cc, $bcc, $integration): bool
    {
        return self::sendOutlookMessage(
            $recipientEmail,
            $mailable->subject ?? 'Notification',
            $mailable->render(),
            $cc,
            $bcc,
            $integration
        );
    }

    protected static function sendOutlookMessage($to, $subject, $html, $cc, $bcc, $integration): bool
    {
        $config = json_decode($integration->value, true);
        $accessToken = $config['access_token'] ?? null;
        if (!$accessToken) return false;

        $payload = [
            'message' => [
                'subject' => $subject,
                'body' => [
                    'contentType' => 'HTML',
                    'content' => $html,
                ],
                'toRecipients' => [['emailAddress' => ['address' => $to]]],
                'ccRecipients' => collect($cc)->map(fn($e) => ['emailAddress' => ['address' => $e]])->toArray(),
                'bccRecipients' => collect($bcc)->map(fn($e) => ['emailAddress' => ['address' => $e]])->toArray(),
            ],
            'saveToSentItems' => true,
        ];

        $res = Http::withToken($accessToken)->post('https://graph.microsoft.com/v1.0/me/sendMail', $payload);
        if (!$res->successful()) Log::error('Outlook send failed', ['response' => $res->json()]);
        return $res->successful();
    }

    /* -----------------------  Gmail (Gmail API)  ----------------------- */

    protected static function sendViaGmailApiNotification($recipientEmail, $notification, $integration): bool
    {
        $notifiable = new AnonymousNotifiable();
        $notifiable->route('mail', $recipientEmail);

        $mail = $notification->toMail($notifiable);
        $subject = $mail->subject ?? 'Notification';
        $html = self::renderMailMessageToHtml($mail);

        return self::sendGmailMessage(
            $recipientEmail,
            $subject,
            $html,
            [],
            [],
            $integration
        );
    }

    protected static function sendViaGmailApiMailable($recipientEmail, $mailable, $cc, $bcc, $integration): bool
    {
        return self::sendGmailMessage(
            $recipientEmail,
            $mailable->subject ?? 'Notification',
            $mailable->render(),
            $cc,
            $bcc,
            $integration
        );
    }

    protected static function sendGmailMessage($to, $subject, $html, $cc, $bcc, $integration): bool
    {
        $accessToken = $integration->value ?? null;
        if (!$accessToken) return false;

        $boundary = Str::random(16);
        $headers  = "To: {$to}\r\n";
        if (!empty($cc)) $headers .= "Cc: " . implode(',', $cc) . "\r\n";
        if (!empty($bcc)) $headers .= "Bcc: " . implode(',', $bcc) . "\r\n";
        $headers .= "Subject: {$subject}\r\n";
        $headers .= "MIME-Version: 1.0\r\n";
        $headers .= "Content-Type: multipart/alternative; boundary=\"$boundary\"\r\n\r\n";

        $body  = "--$boundary\r\n";
        $body .= "Content-Type: text/html; charset=UTF-8\r\n\r\n";
        $body .= $html . "\r\n\r\n";
        $body .= "--$boundary--";

        $rawMessage = base64_encode($headers . $body);
        $rawMessage = str_replace(['+', '/', '='], ['-', '_', ''], $rawMessage);

        $res = Http::withToken($accessToken)
            ->post('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', ['raw' => $rawMessage]);

        if (!$res->successful()) Log::error('Gmail send failed', ['response' => $res->json()]);
        return $res->successful();
    }

    /* -----------------------  MailMessage Rendering  ----------------------- */

    protected static function renderMailMessageToHtml(MailMessage $mail): string
    {
        try {
            // If a custom markdown view is set, try to render it safely
            if ($mail->markdown) {
                if (view()->exists($mail->markdown)) {
                    return view($mail->markdown, $mail->data())->render();
                }
            }

            // If a custom Blade view is set, render it
            if ($mail->view) {
                return view($mail->view, $mail->viewData)->render();
            }
        } catch (\Throwable $e) {
            // If view rendering fails, log and fallback
            \Log::warning('MailMessage view rendering failed, falling back to basic HTML', [
                'error' => $e->getMessage(),
            ]);
        }

        // 🧠 Fallback: manually build HTML from MailMessage properties (works for all)
        $html = '';

        if ($mail->greeting) {
            $html .= "<h2>{$mail->greeting}</h2>";
        }

        foreach ($mail->introLines as $line) {
            $html .= "<p>{$line}</p>";
        }

        if ($mail->actionText && $mail->actionUrl) {
            $html .= '<p><a href="' . e($mail->actionUrl) . '" style="display:inline-block;padding:8px 16px;background:#2563eb;color:#fff;text-decoration:none;">'
                . e($mail->actionText) . '</a></p>';
        }

        foreach ($mail->outroLines as $line) {
            $html .= "<p>{$line}</p>";
        }

        if ($mail->salutation) {
            $html .= "<p>{$mail->salutation}</p>";
        }

        return "<html><body>{$html}</body></html>";
    }
}

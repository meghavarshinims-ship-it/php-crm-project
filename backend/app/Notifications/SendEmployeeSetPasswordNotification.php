<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class SendEmployeeSetPasswordNotification extends Notification
{
    use Queueable;
    
    protected $url;
    protected $name;

    /**
     * Create a new notification instance.
     */
    public function __construct($url, $name)
    {
        $this->url = $url;
        $this->name = $name;
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Set Your Account Password')
            ->greeting("Hello {$this->name},")
            ->line('Your employee account has been created. Please click the button below to set your password and activate your account.')
            ->action('Set Password', $this->url)
            ->line('This link will remain valid until you set your password. If you did not expect this email, you can safely ignore it.');
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            //
        ];
    }
}

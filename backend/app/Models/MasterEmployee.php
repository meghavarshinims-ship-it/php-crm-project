<?php

namespace App\Models;
use Illuminate\Contracts\Auth\CanResetPassword as CanResetPasswordContract;
use Illuminate\Auth\Passwords\CanResetPassword;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Notifications\Messages\MailMessage;
class MasterEmployee extends Authenticatable implements CanResetPasswordContract
{
    use Notifiable, CanResetPassword, SoftDeletes;
    protected $connection = 'mysql';
    protected $table = 'employees';

    protected $guarded = [
        'id'
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_sales_agent' => 'boolean',
        'is_supervisor' => 'boolean',
        'date_of_birth' => 'date',
        'salary_effective_date' => 'date',
        'current_pay' => 'decimal:2',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'deleted_at' => 'datetime',
    ];

    /**
     * Relationship with company
     */
    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    /**
     * Get full name
     */
    public function getFullNameAttribute(): string
    {
        return trim($this->first_name . ' ' . $this->last_name);
    }

    public function getEmailForPasswordReset()
    {
        return $this->work_email;
    }

    public function routeNotificationForMail($notification)
    {
        return $this->work_email;
    }
    public function sendPasswordResetNotification($token)
    {
    
    // 👇 Replace this with your actual React frontend reset URL
    $url = env('FRONTEND_URL').'/reset-password?token=' . $token . '&email=' . urlencode($this->work_email);

    $this->notify(new class($url) extends ResetPassword {
        public $url;

        public function __construct($url)
        {
            $this->url = $url;
        }

        public function toMail($notifiable)
        {
            return (new MailMessage)
                ->from(config('mail.from.address'), config('mail.from.name'))
                ->subject('Reset Your Password')
                ->line('You requested a password reset.')
                ->action('Reset Password', $this->url)
                ->line('If you did not request a password reset, no further action is required.');
        }
    });
}
}
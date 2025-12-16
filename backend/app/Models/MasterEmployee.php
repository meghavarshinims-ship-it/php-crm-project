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
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Config;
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
    
    // ðŸ‘‡ Replace this with your actual React frontend reset URL
    $baseUrl = Cache::pull(
        'reset_url_'.$this->work_email,
         config('app.frontend_url')
    );
    
    $logoUrl = Cache::pull(
        'reset_logo_'.$this->work_email,
         config('app.domain')
    );
    $reset_url = !empty($baseUrl)?$baseUrl:env('FRONTEND_URL');
    
    Config::set('mail.brand.url', $reset_url);
    Config::set('mail.brand.logo', $logoUrl); 
    
    // $company = \App\Models\Company::on('mysql')
    // ->find($this->company_id);
    Log::error('Employee Detail', [
                    $this->company_id, $reset_url
                ]);
    $url = $reset_url.'/reset-password?token=' . $token . '&email=' . urlencode($this->work_email);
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
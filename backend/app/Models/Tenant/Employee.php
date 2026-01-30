<?php

namespace App\Models\Tenant;

use App\Models\City;
use App\Models\Country;
use App\Models\State;
use App\Models\Timezone;
use App\Models\Tenant\PipelineShare;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Laravel\Sanctum\HasApiTokens;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Illuminate\Notifications\Notifiable;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Contracts\Auth\CanResetPassword as CanResetPasswordContract;
use Illuminate\Auth\Passwords\CanResetPassword;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Notifications\Messages\MailMessage;

class Employee extends Authenticatable implements AuditableContract, HasMedia, CanResetPasswordContract
{
    use HasApiTokens, Notifiable, AuditableFieldsTrait, SoftDeletes, Auditable, InteractsWithMedia, CanResetPassword;

    protected $connection = 'tenant';

    protected $guarded = [
        'id'
    ];

    protected $casts = [
        'date_of_birth' => 'date',
        'salary_effective_date' => 'date',
        'is_active' => 'boolean',
        'permissions' => 'array',
        "is_signature_enabled" => "boolean",
        "is_signature_quoted" => "boolean",
        "opportunity_listing_settings" => "array"
    ];

    protected $appends = [
        'signature',
        "profile_picture"
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected static function booted()
    {
        static::created(function ($employee) {
            // Assign default listing settings if not already set
            if (empty($employee->opportunity_listing_settings)) {
                $employee->opportunity_listing_settings = config('opportunity_listing');
                $employee->save();
            }
        });
    }

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('signature');
    }

    public function getSignatureAttribute()
    {
        $signature = $this->getMedia('signature')->first();

        if ($signature) {
            return $signature->getUrl();
        }

        return null;
    }

    public function country(): BelongsTo
    {
        return $this->belongsTo(Country::class);
    }
    
    public function pipelineShare()
    {
        return $this->hasMany(PipelineShare::class, 'user_id'); 
    }
    
    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function state(): BelongsTo
    {
        return $this->belongsTo(State::class);
    }

    public function timezone()
    {
        return $this->belongsTo(Timezone::class);
    }

    public function getTimezoneNameAttribute()
    {
        return $this->timezone?->name;
    }

    public function appointments()
    {
        return $this->hasMany(CalendarAppointment::class, 'team_member');
    }
    
    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'contact_employee');
    }

    public function calendar()
    {
        return $this->belongsTo(Calendar::class);
    }

    public function language()
    {
        return $this->belongsTo(Language::class);
    }

    public function getProfilePictureAttribute()
    {
        $profilePicture = $this->attributes['profile_picture'] ?? null;

        return $profilePicture ? url("storage/{$profilePicture}") : null;
    }
    
    public function role()
    {
      return $this->belongsTo(Role::class,'role_id');
    }
    
    public function isSuperAdmin(): bool
    {
        return $this->role && $this->role->isSuperAdmin();
    }
    
    /**
     * Check if employee has specific permission
     */
    public function hasPermission(string $permission): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        return $this->role ? $this->role->hasPermission($permission) : false;
    }

    /**
     * Get employee's permissions
     */
    public function getPermissions(): array
    {
        return $this->role ? $this->role->getPermissionsList() : [];
    }

    /**
     * Check if employee can access specific module
     */
    public function canAccess(string $module, string $action = 'view'): bool
    {
        return $this->hasPermission("{$module}.{$action}");
    }
    
    public function pipelineShares()
    {
        return $this->hasMany(PipelineShare::class, 'employee_id');
    }
    
    public function integrations()
    {
        return $this->hasMany(Integration::class, 'master_id');
    }
    
    public function company()
    {
        return $this->belongsTo(Company::class, 'company_id', 'id');
    }
    
    public function billings()
    {
        return $this->hasMany(Billing::class);
    }
    
    /**
     * Password Reset Methods
     */
    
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
    $url = env('FRONTEND_URL') . '/reset-password?token=' . $token . '&email=' . urlencode($this->work_email);
    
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
                ->replyTo(config('mail.support.address', config('mail.from.address')))
                ->subject('Reset Your Password')
                ->line('You requested a password reset.')
                ->action('Reset Password', $this->url)
                ->line('If you did not request a password reset, no further action is required.');
        }
    });
}
}
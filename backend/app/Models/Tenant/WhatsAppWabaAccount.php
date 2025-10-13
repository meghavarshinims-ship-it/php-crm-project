<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class WhatsAppWabaAccount extends Model
{
    use HasFactory;

    protected $table = 'whatsapp_waba_accounts';

    protected $connection = 'tenant';

    protected $fillable = [
        'waba_id',
        'business_id',
        'business_name',
        'waba_name',
        'verification_status',
        'ownership_type',
        'phone_count',
        'currency',
        'timezone_id',
        'is_selected',
        'phone_numbers',
        'facebook_data'
    ];

    protected $casts = [
        'phone_numbers' => 'array',
        'facebook_data' => 'array',
        'is_selected' => 'boolean'
    ];

    /**
     * Get the selected WABA account
     */
    public static function getSelected(): ?self
    {
        return self::where('is_selected', true)->first();
    }

    /**
     * Set this WABA as selected and unselect others
     */
    public function setAsSelected(): void
    {
        self::where('is_selected', true)->update(['is_selected' => false]);
        $this->update(['is_selected' => true]);
    }

    /**
     * Get phone numbers for this WABA
     */
    public function phoneNumbers()
    {
        return $this->hasMany(WhatsAppPhoneNumber::class, 'business_account_id', 'waba_id');
    }

    /**
     * Get templates for this WABA
     */
    public function templates()
    {
        return $this->hasMany(WhatsAppTemplate::class, 'business_account_id', 'waba_id');
    }

    /**
     * Check if this WABA is verified
     */
    public function isVerified(): bool
    {
        return $this->verification_status === 'verified';
    }

    /**
     * Check if this WABA is owned
     */
    public function isOwned(): bool
    {
        return $this->ownership_type === 'owned';
    }
}
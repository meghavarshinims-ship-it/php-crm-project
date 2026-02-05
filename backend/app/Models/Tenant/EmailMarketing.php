<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EmailMarketing extends Model
{
    use HasFactory;

    protected $table = 'email_marketing';
    protected $connection = 'tenant';

    protected $fillable = [
        'name',
        'status',
        'is_active',
        'profile_id',
        'timezone_id',
        'outside_timezone',
        'mon',
        'tue',
        'wed',
        'thu',
        'fri',
        'sat',
        'sun',
        'daily_start_time',
        'daily_end_time',
        'campaign_start_date',
        'campaign_end_date',
        'max_emails_per_day',
        'max_new_leads_per_day',
        'leads_count',
        'contacts_count',
        'track_count',
        'replies_count',
        'positive_count',
        'emails_count',
        'progress',
        'record_status'
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'outside_timezone' => 'boolean',
        'mon' => 'boolean',
        'tue' => 'boolean',
        'wed' => 'boolean',
        'thu' => 'boolean',
        'fri' => 'boolean',
        'sat' => 'boolean',
        'sun' => 'boolean',
        'campaign_start_date' => 'date',
        'campaign_end_date' => 'date',
        'record_status' => 'integer'
    ];

    public function timezone()
    {
        return $this->belongsTo(\App\Models\Timezone::class, 'timezone_id');
    }

    public function settings()
    {
        return $this->hasOne(EmailMarketingSetting::class, 'email_marketing_id');
    }

    public function sequences()
    {
        return $this->hasMany(EmailMarketingSequence::class, 'email_marketing_id');
    }
}

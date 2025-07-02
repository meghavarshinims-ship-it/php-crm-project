<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Contact extends Model
{
    use HasFactory;

    protected $connection = 'tenant';

    protected $fillable = [
        'first_name',
        'last_name',
        'primary_email',
        'address',
        'mobile_no',
        'home_phone_no',
        'work_phone_no',
        'gender',
        'interest_level',
        'price_range',
        'profile_picture',
    ];
    public function getProfilePictureAttribute($value)
    {
        if (!$value) {
            return null;
        }
        // If already a full URL, return as is
        if (filter_var($value, FILTER_VALIDATE_URL)) {
            return $value;
        }
        return asset('storage/' . ltrim($value, '/'));
    }

    public function secondaryContacts()
    {
        return $this->hasMany(SecondaryContact::class);
    }

    public function notes()
    {
        return $this->hasMany(Note::class);
    }

    public function tags()
    {
        return $this->belongsToMany(Tag::class, 'contact_tag');
    }

    public function employees()
    {
        return $this->belongsToMany(Employee::class, 'contact_employee');
    }
    public function attachments()
    {
        return $this->hasMany(ContactAttachment::class);
    }
    public function tasks()
    {
        return $this->hasMany(ContactTask::class);
    }
    public function emails()
    {
        return $this->morphMany(Email::class, 'emailable');
    }

    public function sms()
    {
        return $this->morphMany(Sms::class, 'smsable');
    }
    public function properties()
    {
        return $this->hasMany(ContactProperty::class);
    }
}

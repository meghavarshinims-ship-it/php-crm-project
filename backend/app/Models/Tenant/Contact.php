<?php

namespace App\Models\Tenant;

use App\Builders\ContactBuilder;
use App\Http\Requests\ContactRequest;
use App\Models\City;
use App\Models\Country;
use App\Models\State;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class Contact extends Model implements HasMedia, AuditableContract
{
    use HasFactory, InteractsWithMedia, SoftDeletes, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];
    
    protected $hidden = [
        'password',
    ];

    protected $casts = [
        'agent_assign_date' => 'date',
    ];

    public const GENDER_MALE = 'MALE';
    public const GENDER_FEMALE = 'FEMALE';
    public const GENDER_OTHER = 'OTHER';

    public const STATUS_PROTECT = 'PROTECT';
    public const STATUS_UNPROTECT = 'UNPROTECT';

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    protected static function booted()
    {
        static::deleting(function ($contact) {
            if ($contact->isForceDeleting()) {
                $contact->tags()->detach();
                $contact->communities()->detach();
                $contact->regions()->detach();
                $contact->homeDesigns()->detach();

                DB::connection('tenant')
                    ->table('contact_city')
                    ->where('contact_id', $contact->id)
                    ->delete();
            } else {
                $contact->tags()->updateExistingPivot(
                    $contact->tags->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );
                $contact->communities()->updateExistingPivot(
                    $contact->communities->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );
                $contact->regions()->updateExistingPivot(
                    $contact->regions->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );
                $contact->homeDesigns()->updateExistingPivot(
                    $contact->homeDesigns->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );

                DB::connection('tenant')
                    ->table('contact_city')
                    ->where('contact_id', $contact->id)
                    ->update(['deleted_at' => now()]);
            }
        });
    }

    public function messageLogs()
    {
        return $this->morphMany(MessageLog::class, 'loggable');
    }

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('profile');
        $this->addMediaCollection('documents');
    }

    public function getProfileAttribute()
    {
        $profile = $this->getMedia('profile')->first();

        if ($profile) {
            return $profile->getUrl();
        }

        return null;
    }

    public function getCitiesDataAttribute()
    {
        $cityIds = \DB::connection('tenant')->table('contact_city')
            ->where('contact_id', $this->id)
            ->pluck('city_id');

        return City::whereIn('id', $cityIds)->get();
    }

    public function getDocumentsAttribute()
    {
        $data = $this->getMedia('documents');

        $documents = [];

        foreach ($data as $key => $document) {
            $documents[$key]['id'] = $document->id;
            $documents[$key]['type'] = $document->mime_type;
            $documents[$key]['file_name'] = $document->file_name;
            $documents[$key]['name'] = $document->name;
            $documents[$key]['order_column'] = $document->order_column;
            $documents[$key]['url'] = $document->getUrl();
        }

        return array_values(Arr::sort($documents, function ($value) {
            return $value['order_column'];
        }));
    }

    public function setPasswordAttribute($value)
    {
        if ($value != null) {
            $this->attributes['password'] = bcrypt($value);
        }
    }

    public function newEloquentBuilder($builder)
    {
        return new ContactBuilder($builder);
    }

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

    public function secondaryContact()
    {
        return $this->hasOne(SecondaryContact::class);
    }

    public function realtorInfo()
    {
        return $this->hasOne(RealtorInfo::class);
    }

    public function socialReference()
    {
        return $this->belongsTo(SocialReference::class);
    }

    public function agent()
    {
        return $this->belongsTo(Employee::class, "agent_id");
    }

    public function pipline()
    {
        return $this->belongsTo(Pipline::class);
    }

    public function tags()
    {
        return $this->belongsToMany(Tag::class, 'contact_tag', "contact_id", "tag_id");
    }

    public function communities()
    {
        return $this->belongsToMany(Community::class, 'contact_community', "contact_id", "community_id");
    }

    public function cities()
    {
        return $this->belongsToMany(City::class, 'contact_city', "contact_id", "city_id");
    }

    public function regions()
    {
        return $this->belongsToMany(Region::class, 'contact_region', "contact_id", "region_id");
    }

    public function homeDesigns()
    {
        return $this->belongsToMany(HomeDesign::class, 'contact_home_design', "contact_id", "home_design_id");
    }

    public function city()
    {
        return $this->belongsTo(City::class);
    }

    public function country()
    {
        return $this->belongsTo(Country::class);
    }

    public function priceRange()
    {
        return $this->belongsTo(PriceRange::class);
    }

    public function state()
    {
        return $this->belongsTo(State::class);
    }

    public function notes()
    {
        return $this->hasMany(Note::class);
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

    public static function createFromRequest(ContactRequest $request)
    {
        $contact = self::create($request->getContactPayload());

        if ($request->profile_picture) {
            $contact->addMediaFromRequest('profile_picture')
                ->toMediaCollection("profile");
        }

        if ($request->hasFile('documents') && is_array($request->documents)) {
            foreach ($request->documents as $key => $document) {
                $contact->addMedia($document)
                    ->toMediaCollection('documents');
            }
        }

        if ($request->secondary_contacts && count($request->secondary_contacts)) {
            $contact->secondaryContact()->create($request->secondary_contacts);
        }

        if ($request->realtor_infos && count($request->realtor_infos)) {
            $contact->realtorInfo()->create($request->realtor_infos);
        }

        $contact->syncRelations($request);

        return $contact;
    }

    public function updateFromRequest(ContactRequest $request)
    {
        $this->update($request->getContactPayload());

        if ($request->secondary_contacts && count($request->secondary_contacts)) {
            $this->secondaryContact()->delete();
            $this->secondaryContact()->create($request->secondary_contacts);
        }

        if ($request->realtor_infos && count($request->realtor_infos)) {
            $this->realtorInfo()->delete();
            $this->realtorInfo()->create($request->realtor_infos);
        }
        
        $this->syncRelations($request);

        return $this;
    }

    public function syncRelations($request)
    {
        // Communities
        if ($request->communities) {
            $this->communities()->sync($request->communities);
        }

        // Tags
        if ($request->tags) {
            $this->tags()->sync($request->tags);
        }

        // Cities
        if ($request->cities) {
            DB::connection('tenant')->table('contact_city')->where('contact_id', $this->id)->delete();

            $data = [];
            foreach ($request->cities as $cityId) {
                $data[] = [
                    'contact_id' => $this->id,
                    'city_id' => $cityId,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }

            DB::connection('tenant')->table('contact_city')->insert($data);
        }

        // Regions
        if ($request->regions) {
            $this->regions()->sync($request->regions);
        }

        // Home Designs
        if ($request->home_designs) {
            $this->homeDesigns()->sync($request->home_designs);
        }

        return true;
    }
}

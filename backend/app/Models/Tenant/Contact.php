<?php

namespace App\Models\Tenant;

use App\Builders\ContactBuilder;
use App\Http\Requests\ContactRequest;
use App\Models\City;
use App\Models\Country;
use App\Models\State;
use App\Traits\AuditableFieldsTrait;
use App\Traits\AuditableTrait;
use Illuminate\Database\Eloquent\Model;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
use App\Models\Tenant\Call;
use App\Models\Tenant\Opportunity;
use App\Models\Tenant\SecondaryContact;
use App\Models\Tenant\RealtorInfo;
use App\Models\Timezone;
use Carbon\Carbon;

class Contact extends Model implements HasMedia, AuditableContract
{
    use HasFactory, InteractsWithMedia, SoftDeletes, AuditableFieldsTrait, AuditableTrait;
    public $isUpdated = false;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    protected $hidden = [
        'password',
    ];

    protected $casts = [
        'agent_assign_date' => 'date',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        "last_contacted_at" => "datetime",
        'custom_fields' => 'json',
        'shopify_synced_at' => 'datetime',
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
        static::creating(function ($contact) {
            $contact->created_by = auth()->id();
            $contact->created_ip = request()->ip();
            $contact->updated_by = auth()->id();
            $contact->updated_ip = request()->ip();
        });

        static::updating(function ($contact) {
            $contact->updated_by = auth()->id();
            $contact->updated_ip = request()->ip();

            $dirty = $contact->getDirty();
            $addressFields = ['address', 'city_id', 'state_id', 'zip_code', 'country_id'];

            if (count(array_intersect(array_keys($dirty), $addressFields)) > 0) {
                // If any address field changed, reset geocoding
                $contact->geo_status = 'pending';
                $contact->latitude = null;
                $contact->longitude = null;
            }
        });

        static::deleting(function ($contact) {
            $contact->deleted_by = auth()->id();
            $contact->deleted_ip = request()->ip();
            $contact->save();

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
                $contact->homeRequirements()->updateExistingPivot(
                    $contact->homeRequirements->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );

                DB::connection('tenant')
                    ->table('contact_city')
                    ->where('contact_id', $contact->id)
                    ->update(['deleted_at' => now()]);
            }

            $contact->opportunities()->delete();
        });
    }

    public function messageLogs()
    {
        return $this->morphMany(MessageLog::class, 'loggable');
    }

    public function calls()
    {
        return $this->hasMany(Call::class);
    }

    public function opportunities()
    {
        return $this->hasMany(Opportunity::class, 'contact_id', 'id');
    }

    public function owner()
    {
        return $this->belongsTo(Employee::class, "owner_id");
    }

    public function followers()
    {
        return $this->belongsToMany(Employee::class, 'contact_follower', "contact_id", "follower_id");
    }

    public function source_details()
    {
        return $this->belongsTo(LeadSource::class, 'source_id');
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
            $documents[$key]['date'] = $document->created_at->format('M d, Y');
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
        return $this->belongsTo(Employee::class, "created_by");
    }

    public function pipline()
    {
        return $this->belongsTo(Pipline::class);
    }

    public function tags()
    {
        return $this->belongsToMany(Tag::class, 'contact_tag', "contact_id", "tag_id");
    }

    public function homeRequirements()
    {
        return $this->belongsToMany(HomeRequirement::class, 'contact_home_requirement', "contact_id", "home_requirement_id");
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

    public function timezone()
    {
        return $this->belongsTo(Timezone::class, "timezone_id");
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
        return $this->hasMany(Task::class);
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
        $contact_det = $request->getContactPayload();
        $contact_det['created_at'] = Carbon::now('UTC');
        $contact_det['updated_at'] = Carbon::now('UTC');

        $contact_det['full_name'] = !empty($contact_det['last_name']) ? ($contact_det['first_name'] . ' ' . $contact_det['last_name']) : $contact_det['first_name'];
        $contact = self::create($contact_det);

        if ($request->profile_picture) {
            $contact->addMediaFromRequest('profile_picture')
                ->toMediaCollection("profile");

            // auditRelationChange($contact, 'created', 'profile_picture', null, 'Profile picture uploaded', false);
        }

        if ($request->hasFile('documents') && is_array($request->documents)) {
            foreach ($request->documents as $key => $document) {
                $contact->addMedia($document)
                    ->toMediaCollection('documents');
            }

            // auditRelationChange($contact, 'created', 'documents', null, 'Documents uploaded', false);
        }

        if ($request->secondary_contacts && count($request->secondary_contacts)) {
            $contact->secondaryContact()->create($request->secondary_contacts);
        }

        if ($request->realtor_infos && count($request->realtor_infos)) {
            $contact->realtorInfo()->create($request->realtor_infos);
        }

        $contact->syncRelations($request, "Create");

        return $contact;
    }

    public function updateFromRequest(ContactRequest $request)
    {
        $data = $request->getContactPayload();
        unset($data['agent_id'], $data['agent_assign_date'], $data['created_by'], $data['created_at'], $data['created_ip']);
        unset($data['updated_by'], $data['updated_ip']);

        // Filter out unchanged fields with loose comparison to avoid triggering audits for null vs 0/""/etc.
        foreach ($data as $key => $value) {
            // 👇 Skip country code fields from triggering audit/updates
            if (in_array($key, ['phone_number_country_code', 'home_phone_number_country_code'])) {
                unset($data[$key]);
                continue;
            }

            // Functional check to skip unchanged fields (including null vs 0/"" cases)
            if ($this->{$key} == $value || (is_null($this->{$key}) && ($value === 0 || $value === "0" || $value === ""))) {
                unset($data[$key]);
            }
        }

        $allOld = [];
        $allNew = [];


        self::disableAuditing();
        SecondaryContact::disableAuditing();
        RealtorInfo::disableAuditing();

        // 2. Capture Native Changes
        $oldData = $this->getRawOriginal();
        $this->update($data);

        foreach ($this->getChanges() as $field => $newVal) {
            if (in_array($field, ['updated_at', 'agent_assign_date'])) continue;
            $allOld[$field] = $oldData[$field] ?? null;
            $allNew[$field] = $newVal;
        }

        // 3. Capture Secondary Contact Changes
        if ($request->secondary_contacts && count($request->secondary_contacts)) {
            $oldSecondary = $this->secondaryContact()->get()->toArray();
            $this->secondaryContact()->delete();
            $this->secondaryContact()->create($request->secondary_contacts);
            $newSecondary = $this->secondaryContact()->get()->toArray();

            // Compare only if we have data to avoid false positives
            if (json_encode($oldSecondary) !== json_encode($newSecondary)) {
                $allOld['secondaryContact'] = $oldSecondary;
                $allNew['secondaryContact'] = $newSecondary;
            }
        }

        // 4. Capture Realtor Info Changes
        if ($request->realtor_infos && count($request->realtor_infos)) {
            $oldRealtorInfo = $this->realtorInfo()->get()->toArray();
            $this->realtorInfo()->delete();
            $this->realtorInfo()->create($request->realtor_infos);
            $newRealtorInfo = $this->realtorInfo()->get()->toArray();

            if (json_encode($oldRealtorInfo) !== json_encode($newRealtorInfo)) {
                $allOld['realtorInfo'] = $oldRealtorInfo;
                $allNew['realtorInfo'] = $newRealtorInfo;
            }
        }

        // 5. Sync Relations and Collect Changes
        $relationChanges = $this->syncRelations($request, "Update", false);
        if (!empty($relationChanges['new'])) {
            $allOld = array_merge($allOld, $relationChanges['old'] ?? []);
            $allNew = array_merge($allNew, $relationChanges['new'] ?? []);
        }

        // 6. Re-enable Auditing
        self::enableAuditing();
        SecondaryContact::enableAuditing();
        RealtorInfo::enableAuditing();

        // 7. Fire a Single Consolidated Audit
        if (!empty($allNew)) {
            $this->isUpdated = true;
            $user = request()->user();
            \OwenIt\Auditing\Models\Audit::create([
                'user_id' => $user?->id,
                'user_type' => $user ? get_class($user) : null,
                'auditable_id' => $this->id,
                'auditable_type' => get_class($this),
                'event' => 'updated',
                'old_values' => $allOld,
                'new_values' => $allNew,
                'url' => request()->fullUrl(),
                'ip_address' => request()->ip(),
                'user_agent' => request()->userAgent(),
                'contact_id' => $this->id
            ]);
        }

        return $this;
    }

    public function syncRelations($request, $type, $shouldAudit = true)
    {
        $changes = ['old' => [], 'new' => []];

        // Communities
        if ($request->communities) {
            $old = $this->communities()->pluck('id')->toArray();
            $new = $request->communities;
            
            // Check if actually different
            sort($old);
            sort($new);
            
            if ($old != $new) {
                if ($type == "Update") {
                    $this->updateContactUpdatedAt();
                }
                $this->communities()->sync($request->communities);
                if ($shouldAudit) {
                    auditRelationChange($this, 'updated', 'communities', $old, $request->communities);
                } else {
                    $changes['old']['communities'] = $old;
                    $changes['new']['communities'] = $request->communities;
                }
            }
        }

        // Tags
        if ($request->has('tags')) {
            $old = $this->tags()->pluck('tag_id')->toArray();
            $new = $request->tags ?? [];
            
            sort($old);
            sort($new);
            
            if ($old != $new) {
                if ($type == "Update") {
                    $this->updateContactUpdatedAt();
                }
                $this->tags()->sync($new);
                if ($shouldAudit) {
                    auditRelationChange($this, 'updated', 'tags', $old, $new);
                } else {
                    $changes['old']['tags'] = $old;
                    $changes['new']['tags'] = $new;
                }
            }
        }

        // HomeRequirements
        if ($request->home_requirements) {
            $old = $this->homeRequirements()->pluck('home_requirement_id')->toArray();
            $new = $request->home_requirements;
            
            sort($old);
            sort($new);
            
            if ($old != $new) {
                if ($type == "Update") {
                    $this->updateContactUpdatedAt();
                }
                $this->homeRequirements()->sync($request->home_requirements);
                if ($shouldAudit) {
                    auditRelationChange($this, 'updated', 'homeRequirements', $old, $request->home_requirements);
                } else {
                    $changes['old']['homeRequirements'] = $old;
                    $changes['new']['homeRequirements'] = $request->home_requirements;
                }
            }
        }

        // Followers
        if ($request->followers) {
            $old = $this->followers()->pluck('follower_id')->toArray();
            $new = $request->followers;
            
            sort($old);
            sort($new);
            
            if ($old != $new) {
                if ($type == "Update") {
                    $this->updateContactUpdatedAt();
                }
                $this->followers()->sync($request->followers);
                if ($shouldAudit) {
                    auditRelationChange($this, 'updated', 'followers', $old, $request->followers);
                } else {
                    $changes['old']['followers'] = $old;
                    $changes['new']['followers'] = $request->followers;
                }
            }
        }

        // Cities
        if ($request->cities) {
            $old = $this->cities()->pluck('city_id')->toArray();
            $new = $request->cities;
            
            sort($old);
            sort($new = (array)$new);
            
            if ($old != $new) {
                if ($type == "Update") {
                    $this->updateContactUpdatedAt();
                }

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

                if ($shouldAudit) {
                    auditRelationChange($this, 'updated', 'cities', $old, $request->cities);
                } else {
                    $changes['old']['cities'] = $old;
                    $changes['new']['cities'] = $request->cities;
                }
            }
        }

        // Regions
        if ($request->regions) {
            $old = $this->regions()->pluck('id')->toArray();
            $new = $request->regions;
            
            sort($old);
            sort($new);
            
            if ($old != $new) {
                if ($type == "Update") {
                    $this->updateContactUpdatedAt();
                }
                $this->regions()->sync($request->regions);
                if ($shouldAudit) {
                    auditRelationChange($this, 'updated', 'regions', $old, $request->regions);
                } else {
                    $changes['old']['regions'] = $old;
                    $changes['new']['regions'] = $request->regions;
                }
            }
        }

        // Home Designs
        if ($request->home_designs) {
            $old = $this->homeDesigns()->pluck('id')->toArray();
            $new = $request->home_designs;
            
            sort($old);
            sort($new);
            
            if ($old != $new) {
                if ($type == "Update") {
                    $this->updateContactUpdatedAt();
                }
                $this->homeDesigns()->sync($request->home_designs);
                if ($shouldAudit) {
                    auditRelationChange($this, 'updated', 'homeDesigns', $old, $request->home_designs);
                } else {
                    $changes['old']['homeDesigns'] = $old;
                    $changes['new']['homeDesigns'] = $request->home_designs;
                }
            }
        }

        return $shouldAudit ? true : $changes;
    }

    public function updateContactUpdatedAt()
    {
        self::disableAuditing();
        $this->update([
            "updated_at" => now()
        ]);
        self::enableAuditing();

        return true;
    }
    public function appointments()
    {
        return $this->belongsToMany(CalendarAppointment::class, 'appointment_contacts', 'contact_id', 'appointment_id');
    }

    public function shopifyOrders()
    {
        return $this->hasMany(ShopifyOrder::class);
    }

    /**
     * Scope: Find contact by Shopify customer ID
     */
    public function scopeByShopifyId($query, $shopifyCustomerId, $shopDomain = null)
    {
        $query->where('shopify_customer_id', $shopifyCustomerId);

        if ($shopDomain) {
            $query->where('shopify_shop_domain', $shopDomain);
        }

        return $query;
    }

    /**
     * Check if contact is from Shopify
     */
    public function isFromShopify()
    {
        return !is_null($this->shopify_customer_id);
    }
}

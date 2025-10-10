<?php

namespace App\Models\Tenant;

use App\Builders\CommunityBuilder;
use App\Http\Requests\CommunityRequest;
use App\Models\City;
use App\Models\Country;
use App\Models\State;
use App\Traits\AuditableFieldsTrait;
use Illuminate\Database\Eloquent\Model;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class Community extends Model implements HasMedia, AuditableContract
{
    use SoftDeletes, InteractsWithMedia, AuditableFieldsTrait, Auditable;

    protected $connection = 'tenant';

    protected $guarded = [
        "id"
    ];

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    protected static function booted()
    {
        static::deleting(function ($community) {
            if ($community->isForceDeleting()) {
                $community->contacts()->detach();
                $community->homeDesigns()->detach();
                $community->otherCommunities()->detach();
                $community->modelHomes()->detach();
                $community->communityTypes()->detach();
            } else {
                $community->contacts()->updateExistingPivot(
                    $community->contacts->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );
                $community->homeDesigns()->updateExistingPivot(
                    $community->homeDesigns->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );
                $community->otherCommunities()->updateExistingPivot(
                    $community->otherCommunities->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );
                $community->modelHomes()->updateExistingPivot(
                    $community->modelHomes->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );
                $community->communityTypes()->updateExistingPivot(
                    $community->communityTypes->pluck('id')->toArray(),
                    ['deleted_at' => now()]
                );
            }
        });
    }

    public function newEloquentBuilder($builder)
    {
        return new CommunityBuilder($builder);
    }

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('logo');
        $this->addMediaCollection('property_conditions_file');
        $this->addMediaCollection('community_terms_file');
        $this->addMediaCollection('ccnr');
        $this->addMediaCollection('hoa_budget');
        $this->addMediaCollection('video');
    }

    public function getImage($media)
    {
        $image = $this->getMedia($media)->first();

        if ($image) {
            return $image->getUrl();
        }

        return null;
    }

    public function status()
    {
        return $this->belongsTo(Status::class);
    }

    public function productTypeCategory()
    {
        return $this->belongsTo(ProductTypeCategory::class);
    }

    public function priceRange()
    {
        return $this->belongsTo(PriceRange::class);
    }

    public function city()
    {
        return $this->belongsTo(City::class);
    }

    public function country()
    {
        return $this->belongsTo(Country::class);
    }

    public function state()
    {
        return $this->belongsTo(State::class);
    }

    public function region()
    {
        return $this->belongsTo(Region::class, "region_id");
    }

    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'contact_community', "community_id" ,"contact_id");
    }

    public function homeDesigns()
    {
        return $this->belongsToMany(HomeDesign::class, "community_home_design", "community_id", "home_design_id");
    }

    public function otherCommunities()
    {
        return $this->belongsToMany(self::class, 'community_community', "community_id", "related_community_id");
    }

    public function modelHomes()
    {
        return $this->belongsToMany(ModelHome::class, 'community_model_home', "community_id", "mode_home_id");
    }

    public function communityTypes()
    {
        return $this->belongsToMany(CommunityType::class, 'community_community_type', "community_id", "community_type_id");
    }

    public function lots()
    {
        return $this->hasMany(Lot::class);
    }

    public function salesAgent()
    {
        return $this->belongsTo(Employee::class, 'sales_agent_id');
    }
    
    public static function createFromRequest(CommunityRequest $request)
    {
        $community = self::create($request->getCommunityPayload());

        $community->uploadFiles($request);

        $community->syncRelations($request);

        return $community;
    }

    public function uploadFiles($request)
    {
        if ($request->video) {
            $this->addMediaFromRequest('video')->toMediaCollection("video");
        }

        if ($request->logo) {
            $this->addMediaFromRequest('logo')->toMediaCollection("logo");
        }

        if ($request->ccnr) {
            $this->addMediaFromRequest('ccnr')->toMediaCollection("ccnr");
        }

        if ($request->hoa_budget) {
            $this->addMediaFromRequest('hoa_budget')->toMediaCollection("hoa_budget");
        }

        if ($request->community_terms_file) {
            $this->addMediaFromRequest('community_terms_file')->toMediaCollection("community_terms_file");
        }

        if ($request->property_conditions_file) {
            $this->addMediaFromRequest('property_conditions_file')->toMediaCollection("property_conditions_file");
        }

        return true;
    }

    public function updateFromRequest(CommunityRequest $request)
    {
        $this->update($request->getCommunityPayload());
        $this->uploadFiles($request);
        $this->syncRelations($request);

        return $this;
    }

    public function syncRelations($request)
    {
        // Home designs
       $this->homeDesigns()->sync(
        isset($request->home_designs)
            ? array_filter($request->home_designs, fn($id) => is_numeric($id))
            : []
    );


        // Other communities
        if ($request->other_communities) {
            $this->otherCommunities()->sync($request->other_communities);
        }

        // model Homes
        if ($request->model_homes) {
    $modelHomes = array_filter($request->model_homes, fn($id) => $id !== '' && is_numeric($id));
    $this->modelHomes()->sync($modelHomes);
}


        // Community Types
        if ($request->community_types) {
            $this->communityTypes()->sync($request->community_types);
        }

        return true;
    }

    public function files()
    {
        return $this->media()->where('collection_name', 'community_files');
    }

    /**
     * Update the available_specs (total lots count) for this community
     */
    public function updateAvailableSpecs()
    {
        $totalLots = $this->lots()->count();
        $this->update(['available_specs' => $totalLots]);
    }

    /**
     * Get total lots count (convenience method)
     */
    public function getTotalLotsAttribute()
    {
        return $this->lots()->count();
    }
}

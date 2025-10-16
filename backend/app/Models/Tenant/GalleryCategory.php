<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class GalleryCategory extends Model
{
    use HasFactory;

    protected $connection = 'tenant';

    protected $fillable = [
        'name',
        'image_size',
        'type',
        'is_default',
    ];
    protected $casts = [
        'type' => 'array',
        'is_default' => 'boolean',
    ];

    public static function rules($id = null)
    {
        return [
            'name' => 'required|string|max:255',
            'image_size' => 'nullable|string|max:255',
            'type' => 'required|array',
            'type.*' => 'in:community,home_design,model_home',
            'is_default' => 'sometimes|boolean',
        ];
    }
    protected static function boot()
    {
        parent::boot();

        static::deleting(function ($category) {
            if ($category->is_default) {
                throw new \Exception('Default categories cannot be deleted.');
            }
        });
    }

    public function scopeDefault($query)
    {
        return $query->where('is_default', true);
    }

    public function scopeNotDefault($query)
    {
        return $query->where('is_default', false);
    }

   public function scopeCommunity($query)
{
    return $query->whereJsonContains('type', 'community')
                ->orderByRaw('CASE WHEN is_default = 1 THEN id ELSE NULL END ASC')
                ->orderBy('name', 'asc')
                ->orderBy('created_at', 'asc');
}
 
public function scopeHomeDesign($query)
{
    return $query->whereJsonContains('type', 'home_design')
                ->orderByRaw('CASE WHEN is_default = 1 THEN id ELSE NULL END ASC')
                ->orderBy('name', 'asc')
                ->orderBy('created_at', 'asc');
}
 
public function scopeModelHome($query)
{
    return $query->whereJsonContains('type', 'model_home')
                ->orderByRaw('CASE WHEN is_default = 1 THEN id ELSE NULL END ASC')
                ->orderBy('name', 'asc')
                ->orderBy('created_at', 'asc');
}

    public function hasType($type)
    {
        return in_array($type, $this->type ?? []);
    }

    public function getTypesStringAttribute()
    {
        $typeLabels = [
            'community' => 'Community',
            'home_design' => 'Home Design',
            'model_home' => 'Model Home',
        ];

        return collect($this->type)->map(function ($type) use ($typeLabels) {
            return $typeLabels[$type] ?? $type;
        })->implode(', ');
    }

    /**
     * Static helper functions
     */
    public static function getCommunityCategories()
    {
        return self::community()->get();
    }

    public static function getHomeDesignCategories()
    {
        return self::homeDesign()->get();
    }

    public static function getModelHomeCategories()
    {
        return self::modelHome()->get();
    }
}

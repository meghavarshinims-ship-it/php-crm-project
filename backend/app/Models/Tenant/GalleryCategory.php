<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class GalleryCategory extends Model
{
    use HasFactory;

    protected $table = 'gallery_category';

    protected $fillable = [
        'name',
        'image_size',
        'type',
    ];

    /**
     * Scope: Get only community gallery categories
     */
    public function scopeCommunity($query)
    {
        return $query->where('type', 'community');
    }

    /**
     * Scope: Get only home design gallery categories
     */
    public function scopeHomeDesign($query)
    {
        return $query->where('type', 'home_design');
    }

    /**
     * Scope: Get only model home gallery categories
     */
    public function scopeModelHome($query)
    {
        return $query->where('type', 'model_home');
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

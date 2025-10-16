<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Builders\LotBuilder;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use App\Traits\AuditableFieldsTrait;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;
class Lot extends Model implements HasMedia,AuditableContract
{
    use HasFactory, InteractsWithMedia, SoftDeletes, AuditableFieldsTrait, Auditable;
    protected $connection = 'tenant';
    protected $fillable = [
        'lot_number', 'community_id', 'home_design_id', 'phase', 'lot_status_id',
        'address', 'lot_size', 'lot_size_acres', 'lot_facing', 'bedrooms',
        'bathrooms', 'garage_capacity', 'home_design_story_id', 'base_price', 'lot_premium_price',
        'total_price', 'reservation_fee', 'hoa_fees', 'buyer_id',
        'sales_agent_id', 'contract_date', 'closing_date', 'is_qmi',
        'visiting_hours','marketing_description','virtual_tour_url','video_url','is_model_home'
    ];

    protected $casts = [
        'base_price' => 'decimal:2',
        'lot_premium_price' => 'decimal:2',
        'total_price' => 'decimal:2',
        'reservation_fee' => 'decimal:2',
        'hoa_fees' => 'decimal:2',
        'lot_size' => 'decimal:2',
        'lot_size_acres' => 'decimal:2',
        'contract_date' => 'date',
        'closing_date' => 'date',
    ];
/**
     * Register media collections
     */
    public function registerMediaCollections(): void
    {
        // Design documents - accept common document types
        $this->addMediaCollection('design_documents')
            ->acceptsMimeTypes([
                'application/pdf',
                'application/msword',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'application/vnd.ms-excel',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'text/plain',
                'image/jpeg',
                'image/png',
            ]);


        // Lot images - accept only images
        $this->addMediaCollection('lot_images')
            ->acceptsMimeTypes(['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp']);
    }

    public function newEloquentBuilder($query): LotBuilder
    {
        return new LotBuilder($query);
    }

    public function community()
    {
        return $this->belongsTo(Community::class);
    }

    public function homeDesign()
    {
        return $this->belongsTo(HomeDesign::class);
    }

    // public function phase()
    // {
    //     return $this->belongsTo(Phase::class);
    // }

    public function lotStatus()
    {
        return $this->belongsTo(LotStatus::class);
    }

    public function buyer()
    {
        return $this->belongsTo(Contact::class, 'buyer_id');
    }

    public function salesAgent()
    {
        return $this->belongsTo(Employee::class, 'sales_agent_id');
    }

    public function constructionTracking()
    {
        return $this->hasOne(ConstructionTracking::class);
    }

    public function preConstructionSchedule()
    {
        return $this->hasOne(PreConstructionSchedule::class);
    }

    public function lot_images()
    {
        return $this->media()->where('collection_name', 'lot_image')->get()->map(function ($media) {
            return [
                'id' => $media->id,
                'file_name' => $media->file_name,
                'file_url' => $media->getUrl(),
            ];
        });
    }

    /**
     * Get files by collection name
     */
    public function getFilesByCollection($collectionName)
    {
        return $this->media()
            ->where('collection_name', $collectionName)
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($media) {
                return [
                    'id' => $media->id,
                    'name' => $media->name,
                    'file_name' => $media->file_name,
                    'mime_type' => $media->mime_type,
                    'size' => $media->size,
                    'url' => $media->getUrl(),
                    'collection_name' => $media->collection_name,
                    'created_at' => $media->created_at,
                ];
            });
    }

    public function files()
    {
        return $this->media()->where('collection_name', 'lot_image');
    }
}
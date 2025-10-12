<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class WhatsAppTemplate extends Model
{
    protected $fillable = [
        'name',
        'language',
        'category',
        'components',
        'status',
        'template_id',
        'business_account_id',
        'rejection_reason',
        'media_urls'
    ];

    protected $casts = [
        'components' => 'array',
        'media_urls' => 'array'
    ];
    protected $table = 'whatsapp_templates';

    protected $connection = 'tenant';

    const STATUS_PENDING = 'PENDING';
    const STATUS_APPROVED = 'APPROVED';
    const STATUS_REJECTED = 'REJECTED';
    const STATUS_DISABLED = 'DISABLED';

    const CATEGORY_MARKETING = 'MARKETING';
    const CATEGORY_UTILITY = 'UTILITY';
    const CATEGORY_AUTHENTICATION = 'AUTHENTICATION';

    const CATEGORIES = [
        self::CATEGORY_MARKETING,
        self::CATEGORY_UTILITY,
        self::CATEGORY_AUTHENTICATION
    ];

    /**
     * Get header component
     */
    public function getHeaderComponent()
    {
        $components = $this->components ?? [];
        return collect($components)->firstWhere('type', 'HEADER');
    }

    /**
     * Get body component
     */
    public function getBodyComponent()
    {
        $components = $this->components ?? [];
        return collect($components)->firstWhere('type', 'BODY');
    }

    /**
     * Get footer component
     */
    public function getFooterComponent()
    {
        $components = $this->components ?? [];
        return collect($components)->firstWhere('type', 'FOOTER');
    }

    /**
     * Get buttons component
     */
    public function getButtonsComponent()
    {
        $components = $this->components ?? [];
        return collect($components)->firstWhere('type', 'BUTTONS');
    }
}
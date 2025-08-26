<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class EmailTemplate extends Model
{
    use HasFactory;


    protected $connection = 'tenant';

    protected $fillable = [
        'name',
        'subject',
        'html_content',
        'text_content',
        'variables',
        'category',
        'is_active',
        'created_by'
    ];

    protected $casts = [
        'variables' => 'array',
        'is_active' => 'boolean',
    ];


    public function campaigns(): HasMany
    {
        return $this->hasMany(EmailCampaign::class, 'template_id');
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(TenantUser::class, 'created_by');
    }

    public function renderTemplate(array $data = [], $recipientId = null): string
    {
        $content = $this->html_content;

        foreach ($data as $key => $value) {
            $content = str_replace("{{" . $key . "}}", $value, $content);
        }

        $identifier = request()->attributes->get('requestIdentifier');
        // Add tracking pixel if recipient ID is provided
        if ($recipientId) {
            $trackingUrl = route('email.track.open', ['recipient' => $recipientId]). '?tenantname=' . $identifier;
            $trackingUrl = str_replace('http://', 'https://', $trackingUrl);

            $trackingPixel = '<img src="' . $trackingUrl . '" width="1" height="1" alt="" style="display:block !important; visibility:visible !important;" />';
            // Add pixel at the end of body tag if exists, otherwise append
            if (strpos($content, '</body>') !== false) {
                $content = str_replace('</body>', $trackingPixel . '</body>', $content);
            } else {
                $content .= $trackingPixel;
            }

            //\Log::info("Added tracking pixel for recipient {$recipientId}: {$trackingUrl}");
        }

        return $content;
    }
}

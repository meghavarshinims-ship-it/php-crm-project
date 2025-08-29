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

            // Track all links in the email
            $content = $this->addLinkTracking($content, $recipientId, $identifier);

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
    private function addLinkTracking(string $content, int $recipientId, string $tenantIdentifier): string
    {
        // Find all <a> tags with href attributes
        $pattern = '/<a\s+[^>]*href=["\']([^"\']+)["\'][^>]*>(.*?)<\/a>/i';
        
        return preg_replace_callback($pattern, function ($matches) use ($recipientId, $tenantIdentifier) {
            $originalUrl = $matches[1];
            $linkText = $matches[2];
            $fullMatch = $matches[0];
            
            // Skip if it's already a tracking URL or unsubscribe URL
            if (strpos($originalUrl, 'email/track/') !== false || strpos($originalUrl, 'unsubscribe') !== false) {
                return $fullMatch;
            }
            
            // Skip mailto, tel, and anchor links
            if (strpos($originalUrl, 'mailto:') === 0 || strpos($originalUrl, 'tel:') === 0 || strpos($originalUrl, '#') === 0) {
                return $fullMatch;
            }
            
            // Create tracking URL
            $trackingUrl = route('email.track.click', ['recipient' => $recipientId]) 
                . '?tenantname=' . $tenantIdentifier 
                . '&url=' . urlencode($originalUrl);
            $trackingUrl = str_replace('https://', 'http://', $trackingUrl);
            
            // Replace the href with tracking URL
            return str_replace($originalUrl, $trackingUrl, $fullMatch);
        }, $content);
    }
}

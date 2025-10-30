<?php

namespace App\Models\Tenant;

use App\Builders\EmailTemplateBuilder;
use App\Http\Requests\EmailTemplatesRequest;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Arr;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;

class EmailTemplate extends Model implements HasMedia
{
    use HasFactory, InteractsWithMedia;

    protected $connection = 'tenant';

    protected $guarded = [
        'id'
    ];

    protected $casts = [
        'variables' => 'array',
        'is_active' => 'boolean',
    ];

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public function newEloquentBuilder($builder)
    {
        return new EmailTemplateBuilder($builder);
    }

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('attachments');
    }

    public function getAttachmentsAttribute()
    {
        $data = $this->getMedia('attachments');

        $attachments = [];

        foreach ($data as $key => $attachment) {
            $attachments[$key]['id'] = $attachment->id;
            $attachments[$key]['type'] = $attachment->mime_type;
            $attachments[$key]['file_name'] = $attachment->file_name;
            $attachments[$key]['name'] = $attachment->name;
            $attachments[$key]['order_column'] = $attachment->order_column;
            $attachments[$key]['url'] = $attachment->getUrl();
        }

        return array_values(Arr::sort($attachments, function ($value) {
            return $value['order_column'];
        }));
    }

    public function campaigns(): HasMany
    {
        return $this->hasMany(EmailCampaign::class, 'template_id');
    }

    public function emailTemplateFolder()
    {
        return $this->belongsTo(EmailTemplateFolder::class, 'email_template_folder_id');
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(Employee::class, 'created_by');
    }

    public function header()
    {
        return $this->belongsTo(EmailTemplatePart::class, 'header_id');
    }

    public function footer()
    {
        return $this->belongsTo(EmailTemplatePart::class, 'footer_id');
    }

    public function renderTemplate(array $data = [], $recipientId = null): string
    {
        $content = $this->html_content;

        foreach ($data as $key => $value) {
            $content = str_replace("{{" . $key . "}}", $value, $content);
        }

        // Get header
        $headerContent = '';
        if ($this->use_default_header && !$this->header_id) {
            $defaultHeader = EmailTemplatePart::getDefaultHeader();
            if ($defaultHeader) {
                $headerContent = $defaultHeader->renderPart($data);
            }
        } elseif ($this->header_id) {
            $headerContent = $this->header->renderPart($data);
        }

        // Get footer
        $footerContent = '';
        if ($this->use_default_footer && !$this->footer_id) {
            $defaultFooter = EmailTemplatePart::getDefaultFooter();
            if ($defaultFooter) {
                // Add unsubscribe link to footer data
                $footerData = array_merge($data, [
                    'unsubscribe_url' => $recipientId ? $this->generateUnsubscribeUrl($recipientId) : '#',
                ]);
                $footerContent = $defaultFooter->renderPart($footerData);
                
            }
        } elseif ($this->footer_id) {
            $footerData = array_merge($data, [
                'unsubscribe_url' => $recipientId ? $this->generateUnsubscribeUrl($recipientId) : '#'
            ]);
            $footerContent = $this->footer->renderPart($footerData);
        }

        // Combine header + content + footer
        $fullContent = $headerContent . $content . $footerContent;

        $identifier = request()->attributes->get('requestIdentifier');
        // Add tracking pixel if recipient ID is provided
        if ($recipientId) {
            $trackingUrl = route('email.track.open', ['recipient' => $recipientId]). '?tenantname=' . $identifier;
            $trackingUrl = str_replace('http://', 'https://', $trackingUrl);

            // Track all links in the email
            $content = $this->addLinkTracking($content, $recipientId, $identifier);

            $trackingPixel = '<img src="' . $trackingUrl . '" width="1" height="1" alt="" style="display:block !important; visibility:visible !important;" />';
            // Add pixel at the end of body tag if exists, otherwise append
            if (strpos($fullContent, '</body>') !== false) {
                $fullContent = str_replace('</body>', $trackingPixel . '</body>', $fullContent);
            } else {
                $fullContent .= $trackingPixel;
            }

            //\Log::info("Added tracking pixel for recipient {$recipientId}: {$trackingUrl}");
        }

        return $fullContent;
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
    private function generateUnsubscribeUrl($recipientId): string
    {
        $tenantIdentifier = request()->attributes->get('requestIdentifier') 
            ?? request()->query('tenantname') 
            ?? request()->header('x-tenant') 
            ?? env('DEFAULT_TENANT');
        
        return route('email.unsubscribe', ['recipient' => $recipientId]) . '?tenantname=' . $tenantIdentifier;
    }

    public static function createFromRequest(EmailTemplatesRequest $request)
    {
        $emailTemplate = self::create($request->getEmaiLtemplatePayload());

        if ($request->hasFile('attachments') && is_array($request->attachments)) {
            foreach ($request->attachments as $key => $attachment) {
                $emailTemplate->addMedia($attachment)
                    ->toMediaCollection('attachments');
            }
        }

        return $emailTemplate;
    }

    public function updateFromRequest(EmailTemplatesRequest $request)
    {
        $this->update($request->getEmaiLtemplatePayload());

        if ($request->hasFile('attachments') && is_array($request->attachments)) {
            foreach ($request->attachments as $key => $attachment) {
                $this->addMedia($attachment)
                    ->toMediaCollection('attachments');
            }
        }

        return $this;
    }
}

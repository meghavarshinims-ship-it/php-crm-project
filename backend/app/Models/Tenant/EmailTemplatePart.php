<?php
namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\User;

class EmailTemplatePart extends Model
{
    use HasFactory;

    protected $connection = 'tenant';

    protected $fillable = [
        'name',
        'type',
        'html_content', 
        'variables',
        'category',
        'is_default',
        'is_active',
        'description',
        'settings',
        'created_by',
    ];

    protected $casts = [
        'variables' => 'array',
        'settings' => 'array',
        'is_default' => 'boolean',
        'is_active' => 'boolean',
    ];

    const TYPE_HEADER = 'header';
    const TYPE_FOOTER = 'footer';

    public function createdBy()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function renderPart(array $data = []): string
    {
        $content = $this->html_content;

        // Replace template variables
        foreach ($data as $key => $value) {

            if ($key === 'social_links') {
                continue; // skip, handle later
            }

            if (is_array($value) || is_object($value)) {
                $value = '';
            }
            $content = str_replace("{{" . $key . "}}", (string) $value, $content);
        }

        // Replace settings variables
        if ($this->settings) {
            foreach ($this->settings as $key => $value) {

                if ($key === 'social_links') {
                    continue; // skip, handle later
                }

                if (is_array($value) || is_object($value)) {
                    $value = '';
                }
                $content = str_replace("{{" . $key . "}}", (string) $value, $content);
            }
        }

        // Render social links if present
        if (strpos($content, '{{social_links}}') !== false) {
            $links = $data['social_links'] ?? ($this->settings['social_links'] ?? []);
            $content = str_replace('{{social_links}}', $this->generateSocialLinksHtml($links), $content);
        }

        return $content;
    }

    private function generateSocialLinksHtml($links): string
    {
        if (!is_array($links) || empty($links)) return '';

        $icons = [
            'facebook' => 'https://placehold.co/20x20/3b5998/ffffff?text=f',
            'twitter' => 'https://placehold.co/20x20/1da1f2/ffffff?text=t',
            'linkedin' => 'https://placehold.co/20x20/0077b5/ffffff?text=in',
        ];

        $html = '';
        foreach ($icons as $platform => $iconUrl) {
            if (!empty($links[$platform])) {
                $html .= '<a href="' . htmlspecialchars($links[$platform]) . '" style="margin: 0 5px;"><img src="' . $iconUrl . '" alt="' . ucfirst($platform) . '" /></a>';
            }
        }
        return $html;
    }

    public static function getDefaultHeader()
    {
        return self::where('type', self::TYPE_HEADER)
            ->where('is_default', true)
            ->where('is_active', true)
            ->first();
    }

    public static function getDefaultFooter()
    {
        return self::where('type', self::TYPE_FOOTER)
            ->where('is_default', true)
            ->where('is_active', true)
            ->first();
    }
}
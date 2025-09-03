<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use App\Models\Tenant\EmailTemplatePart;

class DefaultEmailTemplatePartsSeeder extends Seeder
{
    public function run()
    {
        // Default Header
        EmailTemplatePart::create([
            'name' => 'Default Header',
            'type' => 'header',
            'html_content' => '
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{subject}}</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8f9fa;">
        <tr>
            <td align="center" style="padding: 20px 0;">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <tr>
                        <td style="padding: 20px; border-bottom: 1px solid #e9ecef;">
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td>
                                        <img src="{{logo_url}}" alt="{{company_name}}" style="height: 40px; width: auto;" />
                                    </td>
                                    <td align="right">
                                        <span style="color: #6c757d; font-size: 14px;">{{company_name}}</span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 30px;">',
            'variables' => ['logo_url', 'company_name', 'subject'],
            'category' => 'default',
            'is_default' => true,
            'description' => 'Default email header with logo and company name',
            'settings' => [
                'logo_url' => 'https://crm.archesconstructioncrm.com/assets/Logo_ACRM-CDD_kj8n.png',
                'company_name' => 'Arches CRM'
            ],
            'created_by' => 1,
        ]);

        // Default Footer
        EmailTemplatePart::create([
            'name' => 'Default Footer',
            'type' => 'footer',
            'html_content' => '
                        </td>
                    </tr>
                    <tr>
                        <td style="background-color: #f8f9fa; padding: 20px; border-top: 1px solid #e9ecef;">
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="color: #6c757d; font-size: 12px;">
                                        <strong>{{company_name}}</strong><br>
                                        {{contact_address}}<br>
                                        Email: {{contact_email}}<br>
                                        Phone: {{contact_phone}}
                                    </td>
                                    <td align="right" style="vertical-align: top;">
                                        <div style="margin-bottom: 10px;">
                                            {{social_links}}
                                        </div>
                                    </td>
                                </tr>
                                <tr>
                                    <td colspan="2" style="padding-top: 10px; border-top: 1px solid #dee2e6; color: #6c757d; font-size: 11px;">
                                        <a href="{{unsubscribe_url}}" style="color: #6c757d; text-decoration: underline;">Unsubscribe</a> | 
                                        <span>© {{current_year}} {{company_name}}. All rights reserved.</span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>',
            'variables' => ['company_name', 'contact_address', 'contact_email', 'contact_phone', 'unsubscribe_url', 'current_year', 'social_links'],
            'category' => 'default',
            'is_default' => true,
            'description' => 'Default email footer with contact info and unsubscribe link',
            'settings' => [
                'company_name' => 'Arches CRM',
                'contact_address' => '123 Business St, City, State 12345',
                'contact_email' => 'contact@yourcompany.com',
                'contact_phone' => '+1 (555) 123-4567',
                'current_year' => date('Y'),
                'social_links' => [
                    'facebook' => 'https://facebook.com/yourcompany',
                    'twitter' => 'https://twitter.com/yourcompany',
                    'linkedin' => 'https://linkedin.com/company/yourcompany'
                ]
            ],
            'created_by' => 1,
        ]);
    }
}
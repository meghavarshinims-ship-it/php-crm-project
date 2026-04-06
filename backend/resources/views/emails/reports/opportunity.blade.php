<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Opportunity Report</title>
</head>
<body style="margin: 0; padding: 40px 20px; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #F4F6FB;">
    
    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto;">
        <!-- Header Logo -->
        <tr>
            <td style="padding-bottom: 20px;">
                <span style="color: #E22B2B; font-weight: bold; font-size: 16px; letter-spacing: 1px;">
                   <span style="font-size: 20px; vertical-align: middle;">&#x25B2;</span> ARCHES CRM
                </span>
            </td>
        </tr>
        
        <!-- Main Content Box -->
        <tr>
            <td style="background-color: #FFFFFF; padding: 40px; border-radius: 4px;">
                <p style="margin: 0 0 10px 0; font-size: 15px; color: #111827;">Hi {{ $recipientName ?? 'User' }},</p>
                <p style="margin: 0 0 30px 0; font-size: 15px; color: #111827;">Please find below the summary of the Opportunity Report from the CRM:</p>
                
                <p style="margin: 0 0 30px 0; font-size: 15px; color: #374151;">Date Range: {{ $reportData['start_date'] }} &ndash; {{ $reportData['end_date'] }}</p>
                
                <!-- Report Details -->
                <p style="margin: 0 0 15px 0; font-size: 15px; font-weight: bold; color: #111827;">Report Details:</p>
                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 20px;">
                    <tr>
                        <td width="33%" style="padding-bottom: 8px; font-size: 15px; color: #6B7280;">Total Opportunities</td>
                        <td width="33%" style="padding-bottom: 8px; font-size: 15px; color: #6B7280;">Opportunities Won</td>
                        <td width="33%" style="padding-bottom: 8px; font-size: 15px; color: #6B7280;">Opportunities Lost</td>
                    </tr>
                    <tr>
                        <td style="padding-bottom: 25px; font-size: 22px; font-weight: bold; color: #3A5BFF;">{{ sprintf('%02d', $reportData['summary']['total_opportunities']) }}</td>
                        <td style="padding-bottom: 25px; font-size: 22px; font-weight: bold; color: #3A5BFF;">{{ sprintf('%02d', $reportData['summary']['won']) }}</td>
                        <td style="padding-bottom: 25px; font-size: 22px; font-weight: bold; color: #3A5BFF;">{{ sprintf('%02d', $reportData['summary']['lost']) }}</td>
                    </tr>
                    <tr>
                        <td style="padding-bottom: 8px; font-size: 15px; color: #6B7280;">In Progress</td>
                        <td></td>
                        <td></td>
                    </tr>
                    <tr>
                        <td style="font-size: 22px; font-weight: bold; color: #3A5BFF;">{{ sprintf('%02d', $reportData['summary']['in_progress']) }}</td>
                        <td></td>
                        <td></td>
                    </tr>
                </table>
                
                <!-- Key Highlights -->
                <p style="margin: 0 0 15px 0; font-size: 15px; font-weight: bold; color: #111827;">Key Highlights:</p>
                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 30px;">
                    <tr>
                        <td width="36%" style="padding-bottom: 8px; font-size: 15px; color: #6B7280;">Total Revenue Closed</td>
                        <td width="33%" style="padding-bottom: 8px; font-size: 15px; color: #6B7280;">Pipeline Value</td>
                        <td width="31%" style="padding-bottom: 8px; font-size: 15px; color: #6B7280;">Conversion Rate</td>
                    </tr>
                    <tr>
                        <td style="font-size: 22px; font-weight: bold; color: #3A5BFF;">${{ str_replace('.00', '', $reportData['highlights']['revenue_closed']) }}</td>
                        <td style="font-size: 22px; font-weight: bold; color: #3A5BFF;">${{ str_replace('.00', '', $reportData['highlights']['pipeline_value']) }}</td>
                        <td style="font-size: 22px; font-weight: bold; color: #3A5BFF;">{{ $reportData['highlights']['conversion_rate'] }}</td>
                    </tr>
                </table>
                
                <!-- Additional Insights -->
                <p style="margin: 0 0 15px 0; font-size: 15px; font-weight: bold; color: #111827;">Additional Insights:</p>
                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 40px;">
                    <tr>
                        <td width="48%" style="padding-bottom: 8px; font-size: 15px; color: #6B7280;">Top Performing Pipeline</td>
                        <td width="52%" style="padding-bottom: 8px; font-size: 15px; color: #6B7280;">Highest Value Opportunity</td>
                    </tr>
                    <tr>
                        <td style="font-size: 22px; font-weight: bold; color: #3A5BFF;">{{ rtrim(str_replace(' Pipeline', '', current(explode(', ', $reportData['highlights']['top_pipeline'])))) }}</td>
                        <td style="font-size: 22px; font-weight: bold; color: #3A5BFF;">${{ str_replace('.00', '', $reportData['highlights']['highest_value']) }}</td>
                    </tr>
                </table>
                
                <!-- Footer Text inside box -->
                <p style="margin: 0 0 5px 0; font-size: 15px; color: #111827;">Please find the detailed report attached for your reference.</p>
                <p style="margin: 0 0 35px 0; font-size: 15px; color: #111827;">Let us know if any further details are required.</p>
                
                <p style="margin: 0 0 5px 0; font-size: 15px; color: #111827;">Thanks &amp; Regards,</p>
                <p style="margin: 0; font-size: 15px; font-weight: bold; color: #111827;">Allison Lubin</p>
            </td>
        </tr>
        
        <!-- Bottom Logos / Social -->
        <tr>
            <td style="padding-top: 25px; padding-left: 5px; padding-right: 5px;">
                <table width="100%" border="0" cellspacing="0" cellpadding="0">
                    <tr>
                        <td align="left" style="background-color: #FEEBEB; padding: 6px 10px; border-radius: 4px; display: inline-block;">
                            <span style="color: #E22B2B; font-weight: bold; font-size: 14px; letter-spacing: 1px;">
                                <span style="font-size: 16px; vertical-align: middle;">&#x25B2;</span>
                            </span>
                        </td>
                        <td align="right">
                             <a href="#" style="text-decoration: none; display: inline-block; width: 24px; height: 24px; line-height: 24px; text-align: center; border-radius: 4px; color: #6B7280; font-size: 16px; font-weight: bold; font-family: Arial, sans-serif; margin-left: 10px;">t</a>
                             <a href="#" style="text-decoration: none; display: inline-block; width: 24px; height: 24px; line-height: 24px; text-align: center; border-radius: 4px; color: #6B7280; font-size: 16px; font-weight: bold; font-family: Arial, sans-serif; margin-left: 10px;">f</a>
                             <a href="#" style="text-decoration: none; display: inline-block; width: 24px; height: 24px; line-height: 24px; text-align: center; border-radius: 4px; color: #6B7280; font-size: 14px; font-weight: bold; font-family: Arial, sans-serif; margin-left: 10px;">in</a>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>

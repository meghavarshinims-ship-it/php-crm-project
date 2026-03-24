<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <!-- <title>Activate Your Account</title> -->
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f4f4f4;
        }
        .container {
            background-color: #ffffff;
            border-radius: 8px;
            padding: 40px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .header h1 {
            color: #2563eb;
            margin: 0;
            font-size: 28px;
        }
        .content {
            margin-bottom: 30px;
        }
        .content p {
            margin: 15px 0;
            font-size: 16px;
        }
        .button-container {
            text-align: center;
            margin: 35px 0;
        }
        .activate-button {
            display: inline-block;
            padding: 14px 40px;
            background-color: #2563eb;
            color: #ffffff !important;
            text-decoration: none;
            border-radius: 6px;
            font-weight: 600;
            font-size: 16px;
            transition: background-color 0.3s;
        }
        .activate-button:hover {
            background-color: #1d4ed8;
        }
        .info-box {
            background-color: #f0f9ff;
            border-left: 4px solid: #2563eb;
            padding: 15px;
            margin: 20px 0;
            border-radius: 4px;
        }
        .info-box p {
            margin: 5px 0;
            font-size: 14px;
            color: #1e40af;
        }
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            text-align: center;
            font-size: 14px;
            color: #6b7280;
        }
        .footer a {
            color: #2563eb;
            text-decoration: none;
        }
        .alternative-link {
            margin-top: 20px;
            padding: 15px;
            background-color: #f9fafb;
            border-radius: 4px;
            font-size: 12px;
            color: #6b7280;
            word-break: break-all;
        }
    </style>
</head>
<body>
    <div class="container">
        <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #2563eb; margin: 0; font-size: 28px;">
                🎉 Welcome to {{ config('app.name') }}!
            </h1>
        </div>

        <div class="content">
            <p>Hello <strong>{{ $companyName }}</strong>,</p>
            
            <p>Thank you for signing up! We're excited to have you on board.</p>
            
            <p>To complete your registration and activate your account, please click the button below:</p>
        </div>

        <div  class="button-container" style="text-align: center; margin: 35px 0;">
            <a href="{{ $activationUrl }}" class="activate-button" style="  display: inline-block;
            padding: 14px 40px;
            background-color: #2563eb;
            color: #ffffff !important;
            text-decoration: none;
            border-radius: 6px;
            font-weight: 600;
            font-size: 16px;
            cursor: pointer;
            border: unset;
            transition: background-color 0.3s;" target="_blank" rel="noopener noreferrer">Activate My Account</a>
        </div>

         <div style="background-color: #f0f9ff; padding: 15px; margin: 20px 0; border-radius: 4px;">
        <p style="margin: 5px 0; font-size: 14px; color: #1e40af;">
            <strong>⏰ Important:</strong> This activation link will expire in <strong>{{ $expiryHours }} hours</strong>.
        </p>
        <p style="margin: 5px 0; font-size: 14px; color: #1e40af;">
            <strong>📅 Expires on:</strong> {{ $expiresAt }}
        </p>
        </div>

        <div class="content">
            <p>After activating your account, you'll be able to:</p>
            <ul>
                <li>Create your workspace</li>
                <li>Set up your team</li>
                <li>Start managing your CRM</li>
            </ul>
        </div>

        <div class="alternative-link">
            <p><strong>Button not working?</strong> Copy and paste this link into your browser:</p>
            <p>{{ $activationUrl }}</p>
        </div>

        <div class="footer">
            <p>If you didn't create an account with {{ config('app.name') }}, you can safely ignore this email.</p>
            <p>Need help? <a href="mailto:{{ config('mail.from.address') }}">Contact our support team</a></p>
            <p>&copy; {{ date('Y') }} {{ config('app.name') }}. All rights reserved.</p>
        </div>
        
    </div>
</body>
</html>

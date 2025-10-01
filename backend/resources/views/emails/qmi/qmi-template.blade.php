<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <title>Email Template</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            background: #f9f9f9;
            padding: 40px;
        }

        .email-container {
            max-width: 600px;
            margin: auto;
            padding: 20px;
            border: 1px solid #eee;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
            border-radius: 8px;
            background: #fff;
            color: #111322;
        }

        .logo {
            text-align: center;
            margin-bottom: 20px;
        }

        .logo img {
            max-height: 60px;
            object-fit: contain;
        }

        .applicant {
            font-size: 14px;
            color: #111322;
        }

        .description {
            font-size: 14px;
            line-height: 1.6;
            color: #111322;
            margin: 12px 20px;
            white-space: pre-wrap;
        }

        .attachments {
            margin-top: 20px;
        }

        .attachments h3 {
            font-size: 14px;
            margin: 0;
            color: #111322;
        }

        .attachments ul {
            list-style: none;
            padding-left: 0;
            margin-top: 10px;
        }

        .attachments li {
            font-size: 14px;
            color: #111322;
            display: flex;
            align-items: center;
            margin-bottom: 8px;
        }

        .file-icon {
            display: inline-block;
            width: 20px;
            height: 20px;
            margin-right: 8px;
            background-color: #eee;
            border-radius: 4px;
            text-align: center;
            line-height: 20px;
            font-weight: bold;
            font-size: 12px;
        }

        .file-name {
            color: #0077CC;
        }

        .footer {
            margin-top: 30px;
        }

        .footer p {
            font-size: 14px;
            margin: 4px 0;
        }

        .footer strong {
            font-weight: bold;
        }
    </style>
</head>

<body>
    <div class="email-container">
        <!-- Company Logo -->
        <div class="logo">
            <img src="https://skad.archestimely.com/file/company_logo/665044cced68b.png?storage=skad" alt="Company Logo">
        </div>

        <!-- Applicant Name -->
        <p class="applicant"><strong>Hello,</strong></p>

        <!-- Description -->
        <div class="description">
            {{ $description }}
        </div>

        <!-- Attachments -->
        @if (isset($fileName))
            <div class="attachments">
                <h3><strong>Attachments:</strong></h3>
                <ul>
                    <li>
                        <span class="file-icon">📄</span>
                        <span class="file-name">{{ $fileName }}</span>
                    </li>
                </ul>
            </div>
        @endif

        <!-- Company Footer -->
        <div class="footer">
            <p>Best Regards</p>
            <p><strong>{{ env('APP_NAME', 'Your Company') }}</strong></p>
        </div>
    </div>
</body>

</html>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Appointment Confirmation</title>
    <style>
        body {
            font-family: 'Arial', sans-serif;
            background-color: #f5f7fa;
            margin: 0;
            padding: 0;
        }
        .email-container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #ffffff;
            border-radius: 10px;
            overflow: hidden;
        }
        .header {
            background-color: #eef2ff;
            text-align: center;
            padding: 30px 20px;
        }
        .header h1 {
            font-size: 20px;
            font-weight: 600;
            color: #1e1e2f;
            margin: 0;
        }
        .logo {
            margin-top: 10px;
            width: 120px;
        }
        .hero-image img {
            width: 100%;
            height: auto;
            display: block;
        }
        .body {
            padding: 20px 30px;
            color: #333;
            font-size: 15px;
            line-height: 1.6;
        }
        .body p {
            margin: 8px 0;
        }
        .body .highlight {
            color: #5c6ac4;
            font-weight: bold;
        }
        .details {
            background-color: #f0f4ff;
            border-radius: 8px;
            padding: 15px;
            margin: 15px 0;
        }
        .details p {
            margin: 5px 0;
        }
        .button-container {
            text-align: center;
            margin: 25px 0;
        }
        .button {
            background-color: #4f46e5;
            color: #fff;
            text-decoration: none;
            padding: 12px 28px;
            border-radius: 6px;
            font-weight: bold;
            display: inline-block;
        }
        .section {
            background-color: #eef2ff;
            padding: 30px;
            text-align: center;
        }
        .section h2 {
            color: #1e1e2f;
            margin-bottom: 20px;
        }
        .feature {
            text-align: left;
            margin-bottom: 20px;
        }
        .feature img {
            width: 100%;
            border-radius: 8px;
            margin-bottom: 10px;
        }
        .footer {
            text-align: center;
            padding: 15px;
            font-size: 12px;
            color: #777;
            background-color: #f9fafc;
        }

        /* Responsive */
        @media screen and (max-width: 600px) {
            .email-container {
                width: 100% !important;
            }
            .body, .section {
                padding: 20px;
            }
            .button {
                width: 100%;
                display: block;
            }
        }
    </style>
</head>
<body>
    <div class="email-container">

        <!-- Header -->
        <div class="header">
            <h1>Ready to get more out of<br>Arches CRM?</h1>
            <img src="{{ asset('images/logo-img.png') }}" alt="Arches CRM" class="logo">
        </div>

        <!-- Hero Image -->
        <div class="hero-image">
            <img src="{{ asset('images/meeting-people.jpg') }}" alt="Meeting">
        </div>

        <!-- Body -->
        <div class="body">
            <p>Thanks for joining us! Now it's time to put <span class="highlight">Arches CRM</span> to work for you.</p>

            <p>Dear {{ $appointment->client_name ?? 'John David' }},</p>

            <p>Thank you for booking an appointment with <strong>{{ $appointment->employee_name ?? 'Albert' }}</strong>.</p>

            <p>We're pleased to confirm your meeting details as follows:</p>

            <div class="details">
                <p>📅 <strong>Date:</strong> {{ \Carbon\Carbon::parse($appointment->start_time)->format('d-m-Y') }}</p>
                <p>⏰ <strong>Time:</strong> {{ \Carbon\Carbon::parse($appointment->start_time)->format('g:i A') }}</p>
                <p>🔗 <strong>Link:</strong> <a href="{{ $appointment->meeting_link ?? 'https://crm.archesconstructioncrm.com/skad/sign-in' }}" style="color:#4f46e5;">{{ $appointment->meeting_link ?? 'https://crm.archesconstructioncrm.com/skad/sign-in' }}</a></p>
            </div>

            <div class="button-container">
                <a href="{{ $appointment->meeting_link ?? 'https://crm.archesconstructioncrm.com/skad/sign-in' }}" class="button">Login Now</a>
            </div>
        </div>

        <!-- Why Arches CRM -->
        <div class="section">
            <h2>Why Arches CRM?</h2>

            <div class="feature">
                <img src="{{ asset('images/all-in-one.png') }}" alt="All-in-One Platform">
                <h3>All-in-One Platform</h3>
                <p>Manage leads, sales, support, and analytics seamlessly in one place.</p>
            </div>

            <div class="feature">
                <img src="{{ asset('images/productivity.png') }}" alt="Boosted Productivity">
                <h3>Boosted Productivity</h3>
                <p>Automate routine tasks and give your team more time to focus on customers.</p>
            </div>
        </div>

        <!-- Footer -->
        <div class="footer">
            <p>No longer want to receive this email? <a href="#" style="color:#4f46e5;text-decoration:none;">Unsubscribe</a></p>
        </div>
    </div>
</body>
</html>

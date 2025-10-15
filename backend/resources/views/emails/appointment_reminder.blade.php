<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Meeting Reminder</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            background-color: #f6f9fc;
            color: #333;
            margin: 0;
            padding: 20px;
        }
        .email-container {
            background: #ffffff;
            max-width: 600px;
            margin: 0 auto;
            border-radius: 10px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            padding: 30px;
        }
        h2 {
            color: #2837db;
            margin-bottom: 10px;
        }
        p {
            font-size: 15px;
            line-height: 1.6;
            margin: 10px 0;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
            border-radius: 8px;
            overflow: hidden;
        }
        th, td {
            text-align: left;
            padding: 12px 10px;
            vertical-align: top;
        }
        th {
            background-color: #f4f6ff;
            color: #2837db;
            width: 30%;
        }
        tr:nth-child(even) td {
            background-color: #fafafa;
        }
        .footer {
            margin-top: 25px;
            font-size: 13px;
            color: #666;
            text-align: center;
        }
    </style>
</head>
<body>
    <div class="email-container">
        <h2>Hi {{ $appointment->first_name ?? 'there' }},</h2>
        <p>⏰ This is a friendly reminder for your upcoming meeting. Here are the details:</p>

        <table>
            <tr>
                <th>📌 Title</th>
                <td>{{ $appointment->appointment_title ?? 'Meeting' }}</td>
            </tr>
            <tr>
                <th>🗓️ Time</th>
                <td>{{ $appointment->start_time }} – {{ $appointment->end_time }}</td>
            </tr>

            @if(!empty($appointment->additional_info))
            <tr>
                <th>📝 Description</th>
                <td>{!! $appointment->additional_info !!}</td>
            </tr>
            @endif

            @if(!empty($appointment->meeting_url))
            <tr>
                <th>💻 Meeting Link</th>
                <td><a href="{{ $appointment->meeting_url }}" style="color:#2837db; text-decoration:none;">{{ $appointment->meeting_url }}</a></td>
            </tr>
            @endif

            @if(!empty($appointment->person_address))
            <tr>
                <th>📍 Location</th>
                <td>{{ $appointment->person_address }}</td>
            </tr>
            @endif
        </table>

        <p>We look forward to connecting with you!</p>

        <div class="footer">
            — The {{ config('app.name') }} Team<br>
            <small>Thank you for choosing us!</small>
        </div>
    </div>
</body>
</html>

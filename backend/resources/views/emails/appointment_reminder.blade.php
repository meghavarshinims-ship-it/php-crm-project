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
            background: #fff;
            max-width: 600px;
            margin: 0 auto;
            border-radius: 10px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            padding: 20px 30px;
        }
        h2 {
            color: #2c3e50;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
        }
        th, td {
            text-align: left;
            padding: 10px;
        }
        th {
            background-color: #f0f3f6;
            width: 30%;
        }
        tr:nth-child(even) {
            background-color: #fafafa;
        }
        .footer {
            margin-top: 25px;
            font-size: 13px;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="email-container">
        <h2>Hi {{ $appointment->first_name ?? 'there' }},</h2>
        <p>This is a reminder for your upcoming meeting:</p>

        <table>
            <tr>
                <th>Title</th>
                <td>{{ $appointment->appointment_title }}</td>
            </tr>
            <tr>
                <th>Time</th>
                <td>{{ $appointment->start_time }} – {{ $appointment->end_time }}</td>
            </tr>
            
            @if(!empty($appointment->additional_info))
            <tr>
                <th>Description</th>
                <td>{{ $appointment->additional_info }}</td>
            </tr>
            @if(!empty($appointment->meeting_url))
            <tr>
                <th>location</th>
                <td>{{  $appointment->meeting_url }}</td>
            </tr>
            @endif
            @if(!empty($appointment->person_address))
            <tr>
                <th>location</th>
                <td>{{ $appointment->person_address }}</td>
            </tr>
            @endif
        </table>

        <p>We look forward to meeting with you!</p>

        <div class="footer">
            — The {{ config('app.name') }} Team
        </div>
    </div>
</body>
</html>

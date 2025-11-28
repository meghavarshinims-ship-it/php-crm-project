<!DOCTYPE html>
<html>
<head>
    <title>Welcome to {{ $reseller->name }}</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #f8f9fa; padding: 20px; text-align: center; border-radius: 5px; margin-bottom: 20px; }
        .button { display: inline-block; padding: 12px 24px; background: #007bff; color: white; text-decoration: none; border-radius: 4px; margin: 10px 5px; }
        .button-success { background: #28a745; }
        .panel { background: #f8f9fa; padding: 15px; border-radius: 4px; margin: 20px 0; border-left: 4px solid #007bff; }
        .details { margin: 20px 0; }
        .details li { margin: 8px 0; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Welcome to {{ $reseller->name }}!</h1>
    </div>

    <p>Hello <strong>{{ $reseller->contact_person }}</strong>,</p>

    <p>Congratulations! Your reseller account <strong>{{ $reseller->business_name }}</strong> has been successfully registered.</p>

    <div class="details">
        <h2>Your Registration Details</h2>
        <ul>
            <li><strong>Reseller Name:</strong> {{ $reseller->name }}</li>
            <li><strong>Business Name:</strong> {{ $reseller->business_name }}</li>
            <li><strong>Contact Person:</strong> {{ $reseller->contact_person }}</li>
            <li><strong>Email:</strong> {{ $reseller->email }}</li>
           <li><strong>Phone:</strong> {{ $reseller->phone_number ? '+91-' . substr($reseller->phone_number, -9) : 'N/A' }}</li>
            <li><strong>Registration Date:</strong> {{ \Carbon\Carbon::parse($reseller->created_at)->format('m/d/Y') }}</li>
            @if(!empty($password))
            <li><strong>Password:</strong> {{ $password }}</li>
            @endif
        </ul>
    </div>

    <div class="panel">
         <h2>Reset Your Password</h2>
        <p>To secure your account, please reset your password by clicking the link below:</p>
        <a href="{{ $resetUrl }}">Reset Your Password</a>
    </div>

    <hr>
    <p style="color: #666; font-size: 12px;">
        If you have any questions, please contact our support team.
    </p>
</body>
</html>
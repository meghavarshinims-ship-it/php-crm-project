<!DOCTYPE html>
<html>
<head>
    <title>Email Preferences</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; background-color: #f3f4f6; color: #1f2937; margin: 0; padding: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
        .card { background: white; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); width: 100%; max-width: 480px; padding: 32px; margin: 20px; }
        h1 { font-size: 24px; font-weight: 700; margin: 0 0 8px; color: #111827; text-align: center; }
        p.subtitle { color: #6b7280; font-size: 14px; text-align: center; margin-bottom: 32px; }
        .form-group { margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between; padding: 12px; border: 1px solid #e5e7eb; border-radius: 8px; }
        .form-group:hover { background-color: #f9fafb; }
        .label-group { flex: 1; }
        label { font-weight: 600; font-size: 16px; color: #374151; display: block; }
        .description { font-size: 13px; color: #6b7280; margin-top: 2px; }
        
        /* Switch */
        .switch { position: relative; display: inline-block; width: 44px; height: 24px; }
        .switch input { opacity: 0; width: 0; height: 0; }
        .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #e5e7eb; transition: .4s; border-radius: 24px; }
        .slider:before { position: absolute; content: ""; height: 18px; width: 18px; left: 3px; bottom: 3px; background-color: white; transition: .4s; border-radius: 50%; }
        input:checked + .slider { background-color: #4f46e5; }
        input:focus + .slider { box-shadow: 0 0 1px #4f46e5; }
        input:checked + .slider:before { transform: translateX(20px); }

        .btn { display: block; width: 100%; background-color: #4f46e5; color: white; padding: 12px; border-radius: 6px; border: none; font-weight: 600; cursor: pointer; margin-top: 24px; font-size: 16px; transition: background-color 0.2s; }
        .btn:hover { background-color: #4338ca; }
        
        .alert { padding: 12px; border-radius: 6px; margin-bottom: 24px; text-align: center; font-size: 14px; }
        .alert-success { background-color: #ecfdf5; color: #065f46; }
        .alert-error { background-color: #fef2f2; color: #991b1b; }
        .unsubscribe-link { display: block; text-align: center; margin-top: 24px; color: #6b7280; font-size: 14px; text-decoration: none; }
        .unsubscribe-link:hover { text-decoration: underline; color: #dc2626; }
    </style>
</head>
<body>
    <div class="card">
        <h1>Email Preferences</h1>
        <p class="subtitle">Manage which emails you want to receive from {{ config('app.name') }}</p>

        @if(session('success'))
            <div class="alert alert-success">{{ session('success') }}</div>
        @endif
        @if(session('error'))
            <div class="alert alert-error">{{ session('error') }}</div>
        @endif

        <form action="{{ route('email.preferences.update', $token) }}" method="POST">
            @csrf
            
            <div class="form-group">
                <div class="label-group">
                    <label for="marketing">Marketing & Promotions</label>
                    <div class="description">Updates about new products, features, and offers.</div>
                </div>
                <label class="switch">
                    <input type="checkbox" id="marketing" name="marketing" value="1" {{ ($preferences['marketing'] ?? true) ? 'checked' : '' }}>
                    <span class="slider"></span>
                </label>
            </div>

            <div class="form-group">
                <div class="label-group">
                    <label for="system">System Notifications</label>
                    <div class="description">Important alerts, updates, and system status.</div>
                </div>
                <label class="switch">
                    <input type="checkbox" id="system" name="system" value="1" {{ ($preferences['system'] ?? true) ? 'checked' : '' }}>
                    <span class="slider"></span>
                </label>
            </div>

            <div class="form-group">
                <div class="label-group">
                    <label for="billing">Billing & Invoices</label>
                    <div class="description">Invoices, payment confirmations, and billing alerts.</div>
                </div>
                <label class="switch">
                    <input type="checkbox" id="billing" name="billing" value="1" {{ ($preferences['billing'] ?? true) ? 'checked' : '' }}>
                    <span class="slider"></span>
                </label>
            </div>

            <button type="submit" class="btn">Save Preferences</button>
            <a href="{{ route('unsubscribe.confirm', $token) }}" class="unsubscribe-link" onclick="return confirm('Are you sure you want to stop receiving all emails?')">Unsubscribe from all emails</a>
        </form>
    </div>
</body>
</html>

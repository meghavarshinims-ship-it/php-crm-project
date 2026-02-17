@props(['company'])

@php
    $unsubscribeUrl = \App\Services\EmailService::getUnsubscribeUrl($company);
    $preferencesUrl = \App\Services\EmailService::getPreferencesUrl($company);
@endphp

<div style="margin-top: 40px; border-top: 1px solid #e5e7eb; padding-top: 20px; text-align: center; font-size: 12px; color: #6b7280; font-family: sans-serif;">
    <p style="margin-bottom: 12px;">
        <strong>{{ config('app.name') }}</strong>
        @if($company->address)
            <br>{{ $company->address }}
        @else
            <br>123 Business Street, Tech City, TC 90210
        @endif
    </p>
    <p>
        You received this email because you are registered with {{ config('app.name') }}.
    </p>
    <p>
        <a href="{{ $preferencesUrl }}" style="color: #4f46e5; text-decoration: none; margin-right: 15px;">Manage Preferences</a>
        <a href="{{ $unsubscribeUrl }}" style="color: #9ca3af; text-decoration: underline;">Unsubscribe</a>
    </p>
</div>

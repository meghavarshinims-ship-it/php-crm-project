@component('mail::message')

# Welcome to {{ $reseller->name }}!

Hello **{{ $reseller->contact_person }}**,

Congratulations! Your reseller account **{{ $reseller->business_name }}** has been successfully registered.

## Your Registration Details

- **Reseller Name:** {{ $reseller->name }}
- **Business Name:** {{ $reseller->business_name }}
- **Contact Person:** {{ $reseller->contact_person }}
- **Email:** {{ $reseller->email }}
- **Phone:** {{ $reseller->phone_number }}
- **Registration Date:** {{ \Carbon\Carbon::parse($reseller->created_at)->format('F j, Y') }}

@component('mail::panel')
### Your Login Credentials

- **Email:** `{{ $reseller->email }}`
- **Password:** `{{ $password }}`

**Important:** Please change your password after first login for security reasons.
@endcomponent

## Get Started Now

@component('mail::button', ['url' => $reseller->resellerUrl ?? url('/login')])
Access Your Dashboard
@endcomponent

@component('mail::panel')
### Quick Access

You can also copy and bookmark this login URL:

**{{ $reseller->resellerUrl ?? url('/login') }}**
@endcomponent
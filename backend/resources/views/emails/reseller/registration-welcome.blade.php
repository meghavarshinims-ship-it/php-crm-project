@component('mail::message')

# Welcome to {{ $reseller->name }}!

Hello **{{ $reseller->name }}**,

Congratulations! Your reseller **{{ $reseller->name }}** has been successfully registered.

## Your Registration Details

- **Reseller:** {{ $reseller->name }}
- **Admin:** {{ $reseller->name }}
- **Email:** {{ $reseller->email }}
- **Date:** {{ \Carbon\Carbon::parse($reseller->created_at)->format('F j, Y') }}

## Get Started Now

@component('mail::button', ['url' => $reseller->resellerUrl])
Access Dashboard
@endcomponent

@component('mail::panel')
### Your Dashboard Link

You can also copy and bookmark this link for easy access:

**{{ $reseller->resellerUrl }}**

Save this link to access your dashboard anytime!
@endcomponent

@endcomponent
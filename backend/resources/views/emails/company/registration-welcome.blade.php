@component('mail::message')

# 🎉 Welcome to {{ $company->name }}!

Hello **{{ $user->name }}**,

Congratulations! Your company **{{ $company->name }}** has been successfully registered.

## Your Registration Details

- **Company:** {{ $company->name }}
- **Admin:** {{ $user->name }}
- **Email:** {{ $user->email }}
- **Date:** {{ $company->created_at->format('F j, Y') }}

## Get Started Now

@component('mail::button', ['url' => $company->subdomainUrl])
Access Dashboard
@endcomponent

@component('mail::panel')
### 📋 Your Dashboard Link

You can also copy and bookmark this link for easy access:

**{{ $company->subdomainUrl }}**

Save this link to access your dashboard anytime!
@endcomponent

@endcomponent

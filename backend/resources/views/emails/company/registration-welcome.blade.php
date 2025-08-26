@component('mail::message')

# 🎉 Welcome to {{ $company->name }}!

Hello **{{ $user->name }}**,

Congratulations! Your company **{{ $company->name }}** has been successfully registered.

## Your Registration Details

- **Company:** {{ $company->name }}
- **Admin:** {{ $user->name }}
- **Username:** {{ $employee->username }}
- **Email:** {{ $user->email }}
- **Date:** {{ $company->created_at->format('F j, Y') }}

## Get Started Now

@component('mail::button', ['url' => $company->companyUrl])
Access Dashboard
@endcomponent

@component('mail::panel')
### 📋 Your Dashboard Link

You can also copy and bookmark this link for easy access:

**{{ $company->companyUrl }}**

Save this link to access your dashboard anytime!
@endcomponent

@endcomponent

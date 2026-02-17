{{-- emails/employee/registration.blade.php --}}
@component('mail::message')

Hello **{{ $employee->name }}**,

# Welcome to {{ $company->name }}!

We're excited to have you join our team.

## Here are your login details:

- **Username:** {{ $employee->username }}
- **Email:** {{ $employee->email }}
- **Temporary Password:** {{ $password }}

{{-- Display the sign-in URL --}}
You can log in at: [{{ $signinUrl ?? 'Sign In' }}]({{ $signinUrl ?? '#' }})

For your security, please change your password as soon as possible.
Click the link below to set a new password:

[Change Password]({{ $resetUrl }})

If you have any questions or need assistance, feel free to contact us.

Best regards,

{{ $company->name }} Team

<x-email-footer :company="$company" />

@endcomponent
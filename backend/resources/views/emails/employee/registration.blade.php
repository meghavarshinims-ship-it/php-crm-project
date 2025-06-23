@component('mail::message')

Hello **{{ $employee->name }}**,

# Welcome to {{ $company->name }}!

We’re excited to have you join our team.

## Here are your login details:

- **Username:** {{ $employee->username }}
- **Temporary Password:** {{ $password }}

You can log in at: [{{ $company->subdomainUrl }}]({{ $company->subdomainUrl }})

For your security, please change your password as soon as possible.
Click the link below to set a new password:

[Change Password]({{ $company->subdomainUrl }})

If you have any questions or need assistance, feel free to contact us.

Best regards,

{{ $company->name }} Team

@endcomponent

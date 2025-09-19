@component('mail::message')
# Appointment Scheduled

Dear {{ $employee->first_name }} {{ $employee->last_name }},

Your appointment has been successfully scheduled.

**Appointment Details:**

- **Title:** {{ $appointment->appointment_title }}
- **Date:** {{ \Carbon\Carbon::parse($appointment->start_time)->format('F j, Y') }}
- **Time:** {{ \Carbon\Carbon::parse($appointment->start_time)->format('g:i A') }} – {{ \Carbon\Carbon::parse($appointment->end_time)->format('g:i A') }}
- **Status:** {{ ucfirst($appointment->status) }}
- **With:** {{ $company->first_name }}
- **Additional Info:** {{ $appointment->additional_info ?? 'N/A' }}

@component('mail::button', ['url' => $appointment->manage_link ?? '#' ])
Manage Appointment
@endcomponent

We look forward to seeing you.

Thanks,<br>
{{ $company->first_name }}
@endcomponent
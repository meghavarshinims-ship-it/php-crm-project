@component('mail::message')

{{-- Logo --}}
@if(config('mail.brand.logo'))
<p align="center">
    <img src="{{ config('mail.brand.logo') }}" alt="Arches CRM Logo" style="max-width:180px;">
</p>
@endif

Hi **{{ $user->name ?? $user->email ?? 'User' }}**,

As you begin using **Arches CRM**, we want you to know that our team is here to support you every step of the way.

If you need help setting up your pipeline, adding deals, importing contacts, or navigating any feature within the platform, please don’t hesitate to reach out. We’re happy to assist you in getting the most out of your CRM experience.

With Arches CRM, you can manage leads efficiently, track deals through your sales pipeline, and gain better visibility into your business performance. We’re excited to have you on board and look forward to being part of your growth journey.

Feel free to contact us anytime if you have questions or need guidance.

Best regards,  
**The Arches CRM Team**

<x-email-footer :company="$company" />

@endcomponent

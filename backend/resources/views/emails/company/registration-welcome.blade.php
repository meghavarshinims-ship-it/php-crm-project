<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
</head>

<body style="margin:0; padding:0; background:#f4f6fb; font-family:Arial, sans-serif;">

<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb; padding:30px 0;">
<tr>
<td align="center">

<!-- LOGO HEADER -->
<table width="600" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
<tr>
<td align="center">
<a href="{{ config('app.frontend_url') . '/sign-in' }}" style="display:inline-block;">
    <img src="{{ env('MAIL_BRAND_LOGO') }}"
         alt="{{ config('app.name') }}"
         style="display:block; width:100%; max-width:320px; height:auto; margin-top: 30px;">
</a>
</td>
</tr>
</table>

<!-- MAIN CARD -->
<table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:10px; overflow:hidden;">
<tr>
<td style="padding:30px; color:#333333; font-size:15px; line-height:1.6;">

<h2 style="margin-top:0;">Hi {{ $user->name }},</h2>

<h2>Welcome to Arches CRM</h2>

<p>We’re excited to have you onboard.</p>

<p>
Arches isn’t just another CRM. It simplifies execution, automates busy work,
and gives you full visibility into your pipeline and performance.
</p>

<h3>Here’s what you can start doing right away:</h3>

<ul>
<li>
    <a href="https://www.youtube.com/watch?v=4MOO_zWfb84" target="_blank" style="color:#2f3bd6; text-decoration:none;">
    Add your first lead or contact
  </a>
</li>

<li>
  <a href="https://www.youtube.com/watch?v=l0P9z-taSW0" target="_blank" style="color:#2f3bd6; text-decoration:none;">
    Build your first pipeline stage
  </a>
</li>
<li>
    <a href="https://www.youtube.com/watch?v=2g-f6eG7-C8" target="_blank" style="color:#2f3bd6; text-decoration:none;">
    Automate a follow-up workflow</li>
    </a>
<li>
    <a href="https://www.youtube.com/watch?v=BCS4zxceFMs" target="_blank" style="color:#2f3bd6; text-decoration:none;">
    Connect email, calling, or WhatsApp</li>
    </a>
<li>
  <a href="https://www.youtube.com/watch?v=OEZ44TGd6nc" target="_blank" style="color:#2f3bd6; text-decoration:none;">
    Explore your live dashboard
  </a>
</li>
</ul>

<p>
<strong>The fastest way to see value?</strong><br>
Set up one real deal inside the system today.
</p>

<h3>Need help getting started?</h3>

<p style="margin:0;">
👉 <a href="https://archescrm.com/contact-us.php#c176252785961643285" style="color:#2f3bd6; text-decoration:none;">Book a Quick Onboarding Call</a><br>
👉 <a href="https://archescrm.com/platform-videos.php" style="color:#2f3bd6; text-decoration:none;">Watch the 3-Minute Getting Started Video</a><br>
👉 <a href="https://archescrm.com/faq.php" style="color:#2f3bd6; text-decoration:none;">Visit the Help Center</a>
</p>

<p>
Our team is here to support you every step of the way.<br>
Let’s build something powerful 🚀
</p>

<p>
<strong>Welcome aboard,</strong><br>
{{ $user->name }}
</p>

<!-- WHY ARCHES CRM -->
<table width="100%" cellpadding="0" cellspacing="0" style="background:#2f3bd6; border-radius:10px; color:#ffffff; padding:25px; margin-top:15px;">
<tr>
<td align="center">

<h2 style="margin:0 0 20px 0; color: #ffffff;">Why Arches CRM?</h2>

<!-- Feature 1 -->
<table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
<tr>
<td width="50%" style="padding-right:15px;">
<img src="{{ $message->embed(public_path('images/all-in-one.png')) }}" width="100%" style="border-radius:8px;">
</td>
<td width="50%" style="text-align:left;">
<h3 style="margin:0 0 5px 0; color:#ffffff;">All-in-One Platform</h3>
<p style="margin:0; font-size:14px; color:#dfe4ff;">
Manage leads, sales, support, and analytics seamlessly in one place.
</p>
</td>
</tr>
</table>

<!-- Feature 2 -->
<table width="100%" cellpadding="0" cellspacing="0">
<tr>
<td width="50%" style="padding-right:15px;">
<img src="{{ $message->embed(public_path('images/productivity.png')) }}" width="100%" style="border-radius:8px;">
</td>
<td width="50%" style="text-align:left;">
<h3 style="margin:0 0 5px 0; color:#ffffff;">Boosted Productivity</h3>
<p style="margin:0; font-size:14px; color:#dfe4ff;">
Automate routine tasks and give your team more time to focus on customers.
</p>
</td>
</tr>
</table>

</td>
</tr>
</table>

<!-- NEED HELP -->
<table width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;">
<tr>
<td align="center" style="color:#666666; font-size:14px; line-height:1.5;">

<h3 style="margin:0 0 6px 0; color:#444444;">Need Help?</h3>

<p style="margin:0;">
Please send any feedback or bug reports to<br>
<a href="mailto:sales@hexagonitsolutions.com"
   style="color:#2f3bd6; text-decoration:none; font-weight:bold;">
   sales@hexagonitsolutions.com
</a>
</p>
<!-- SOCIAL ICONS -->
<table cellpadding="0" cellspacing="0" align="center" style="margin-bottom:20px; margin-top:10px">
<tr>

<td align="center" style="padding:0 8px;">
<a href="https://www.facebook.com/ArchesCRM/" target="_blank">
<img src="https://cdn-icons-png.flaticon.com/512/733/733547.png" width="24" height="24" style="display:block;">
</a>
</td>

<td align="center" style="padding:0 8px;">
<a href="https://www.linkedin.com/company/archescrm/" target="_blank">
<img src="https://cdn-icons-png.flaticon.com/512/733/733561.png" width="24" height="24" style="display:block;">
</a>
</td>

<td align="center" style="padding:0 8px;">
<a href="https://www.instagram.com/archescrm/" target="_blank">
<img src="https://cdn-icons-png.flaticon.com/512/733/733558.png" width="24" height="24" style="display:block;">
</a>
</td>

</tr>
</table>

</td>
</tr>
</table>

<!-- COPYRIGHT -->
<table width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;">
<tr>
<td align="center" style="font-size:13px; color:#777777;">
© {{ date('Y') }} {{ config('mail.from.name') }}. All rights reserved.
</td>
</tr>
</table>


</td>
</tr>
</table>

</td>
</tr>
</table>

</body>
</html>
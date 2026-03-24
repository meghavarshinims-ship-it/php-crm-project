@props(['url'])
@php
    $brandUrl = config('mail.brand.url', config('app.url'));
    $brandLogo = config('mail.brand.logo');
@endphp
<table width="100%" cellpadding="0" cellspacing="0">
<tr>
<td align="center" style="padding-top:30px; padding-bottom:20px;">
    <a href="https://archescrm.com/contact-us.php#c176252785961643285" style="display:inline-block;">
        <img src="https://app.archescrm.com/images/logo-img.png"
             style="display:block; width:100%; max-width:320px; height:auto;"
             alt="Logo">
    </a>
</td>
</tr>
</table>
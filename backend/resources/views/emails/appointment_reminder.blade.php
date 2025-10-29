<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Meeting Reminder</title>
</head>
<body style="margin:0; padding:0; background-color:#f5f7fa; font-family:Arial, sans-serif;">

    <!-- Wrapper -->
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f5f7fa; padding:20px 0;">
        <tr>
            <td align="center">

                <!-- Container -->
                <table width="600" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff; border-radius:10px; overflow:hidden;">

                    <!-- Header -->
                    <tr>
                        <td align="center" style="background-color:transparent; padding:20px 20px;">
                            <table cellpadding="0" cellspacing="0" border="0" width="100%">
                                <tr>
                                    
                                    <td align="center">
                                        <img src="{{ asset('images/logo-img.png') }}" alt="Arches CRM" width="150" style="display:block;">
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    

                    <!-- Body -->
                    <tr>
                        <td style="padding:30px; color:#333333; font-size:15px; line-height:1.6;">
                            <p style="color:#4f46e5; font-weight:600; margin-top:0;text-align:center;">Thanks for joining us! Now it’s time to put Arches CRM to work for you.</p>

                            <p style="margin:10px 0; text-align:center;">Dear <strong>{{ $appointment->first_name ?? 'there' }}</strong>,</p>

                            <p style="margin:10px 0; text-align:center;">This is a friendly reminder about our upcoming meeting scheduled for {{ $appointment->start_time }} – {{ $appointment->end_time }}.</p>

                            <p style="margin:10px 0; text-align:center;">We’re pleased to confirm your meeting details as follows:</p>

                            <!-- Details Box -->
                            <table width="100%" cellpadding="10" cellspacing="0" border="0" style="border-radius:8px; margin:15px 0;">
                                <tr>
                                    <td style="font-size:14px; color:#333; text-align:left;">
                                        <p style="margin-bottom: 15px; text-align:left; "> 📅 <strong>Meeting Details</p>
                                       <p style="margin-bottom: 10px; text-align:left; "> 📅 <strong>Date:</strong> {{ $appointment->start_time }}<br></p>
                                       <p style="margin-bottom: 10px; text-align:left;">   ⏰ <strong>Time:</strong> {{ $appointment->end_time }}</p>
                                       <p style="margin-bottom: 10px; text-align:left;">
                                            @if($appointment->additional_info)
                                                📝 <strong>Meeting Description:</strong><br>
                                                {!! $appointment->additional_info !!}<br>
                                            @endif 
                                       </p>
                                       <p style="margin-bottom: 15px; text-align:left;"> @if($appointment->meeting_url)
                                            📍 <strong>Location:</strong> {{$appointment->meeting_url}}<br>
                                        @endif</p>
                                        <p style="margin-bottom: 10px; text-align:center; "> Please let us know if you’re unable to attend or need to reschedule.</p>
                                        <p style="margin-bottom: 10px; text-align:center; "> Looking forward to our discussion.</p>
                                     
                                         
                                       
                                       
                                    </td>
                                </tr>
                            </table>

                            
                        </td>
                    </tr>

                    <!-- Why Arches CRM Section -->
                    <tr>
                        <td style="background-color:#2837db; padding:30px; text-align:center; color:#ffffff;">
                            <h2 style="margin:0 0 20px 0; font-size:22px; color:#ffffff;">Why Arches CRM?</h2>

                            <!-- Feature 1 -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;">
                                <tr>
                                    <td style="width: 50%; text-align:center;padding-right:25px;">
                                        <img src="{{ asset('images/all-in-one.png') }}" alt="All-in-One Platform" width="100%" style="border-radius:8px; margin-bottom:10px;">
                                        {{-- <h3 style="margin:5px 0; font-size:18px; color:#ffffff;">All-in-One Platform</h3>
                                        <p style="margin:0; font-size:14px; color:#dfe4ff;">Manage leads, sales, support, and analytics seamlessly in one place.</p> --}}
                                    </td>
                                    <td style=" text-align:center;">
                                        <h3 style="margin:5px 0; font-size:18px; color:#ffffff;">All-in-One Platform</h3>
                                        <p style="margin:0; font-size:14px; color:#dfe4ff;">Manage leads, sales, support, and analytics seamlessly in one place.</p>
                                    </td>
                                </tr>
                            </table>

                            <!-- Feature 2 -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td style="width: 50%; text-align:center;padding-right:25px;">
                                        <img src="{{ asset('images/productivity.png') }}" alt="Boosted Productivity" width="100%" style="border-radius:8px; margin-bottom:10px;">
                                        {{-- <h3 style="margin:5px 0; font-size:18px; color:#ffffff;">Boosted Productivity</h3>
                                        <p style="margin:0; font-size:14px; color:#dfe4ff;">Automate routine tasks and give your team more time to focus on customers.</p> --}}
                                    </td>
                                    <td style="text-align:center;">
                                        <h3 style="margin:5px 0; font-size:18px; color:#ffffff;">Boosted Productivity</h3>
                                        <p style="margin:0; font-size:14px; color:#dfe4ff;">Automate routine tasks and give your team more time to focus on customers.</p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Footer -->
                    {{-- <tr>
                        <td style="background-color:#f9fafc; text-align:center; padding:15px;">
                            <p style="font-size:12px; color:#777777; margin:0;">
                                No longer want to receive this email? 
                                <a href="#" style="color:#4f46e5; text-decoration:none;">Unsubscribe</a>
                            </p>
                        </td>
                    </tr> --}}

                </table>
            </td>
        </tr>
    </table>

</body>
</html>

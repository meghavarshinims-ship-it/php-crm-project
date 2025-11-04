<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Invoice Notification</title>
</head>
<body style="margin:0; padding:0; background-color:#f5f7fa; font-family:Arial, sans-serif;">

    <!-- Wrapper -->
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f5f7fa; padding:20px 0;">
        <tr>
            <td align="center">

                <!-- Container -->
                <table width="600" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff; border-radius:10px; overflow:hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">

                    <!-- Header -->
                    <tr>
                        <td align="center" style="background-color:#4f46e5; padding:30px 20px;">
                            <table cellpadding="0" cellspacing="0" border="0" width="100%">
                                <tr>
                                    <td align="center">
                                        <img src="{{ asset('images/logo-img.png') }}" alt="Trackforce" width="150" style="display:block;">
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center" style="padding-top:20px;">
                                        <h1 style="color:#ffffff; margin:0; font-size:28px; font-weight:600;">INVOICE</h1>
                                        <p style="color:#e0e7ff; margin:10px 0 0 0; font-size:16px;">#{{ $invoice['id'] }}</p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Invoice Details -->
                    <tr>
                        <td style="padding:30px;">
                            <!-- Company & Date Info -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:30px;">
                                <tr>
                                    <td width="50%" style="vertical-align:top;">
                                        <h3 style="color:#333333; margin:0 0 10px 0; font-size:16px;">Bill To:</h3>
                                        <p style="color:#666666; margin:0; font-size:14px; line-height:1.4;">
                                            {{ $invoice['c_name'] }}<br>
                                            {{ $addressLine }}
                                        </p>
                                    </td>
                                    <td width="50%" style="vertical-align:top; text-align:right;">
                                        <table cellpadding="0" cellspacing="0" border="0" style="margin-left:auto;">
                                            <tr>
                                                <td style="text-align:right;">
                                                    <p style="color:#666666; margin:0 0 5px 0; font-size:14px;">
                                                        <strong>Invoice Date:</strong> {{ $invoice['created_date'] }}
                                                    </p>
                                                    <p style="color:#666666; margin:0 0 5px 0; font-size:14px;">
                                                        <strong>Due Date:</strong> {{ $invoice['due_date'] }}
                                                    </p>
                                                    <p style="color:#666666; margin:0; font-size:14px;">
                                                        <strong>Status:</strong> 
                                                        <span style="text-transform:capitalize; color:
                                                            @if($invoice['status'] === 'paid') #10b981
                                                            @elseif($invoice['status'] === 'partially_paid') #f59e0b
                                                            @else #ef4444
                                                            @endif">
                                                            {{ str_replace('_', ' ', $invoice['status']) }}
                                                        </span>
                                                    </p>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Billing Information -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc; border-radius:8px; padding:20px; margin-bottom:30px;">
                                <tr>
                                    <td>
                                        <h3 style="color:#333333; margin:0 0 15px 0; font-size:16px;">📋 Billing Information</h3>
                                        <table width="100%" cellpadding="5" cellspacing="0">
                                            <tr>
                                                <td width="40%" style="color:#666666; font-size:14px;">Billing Type:</td>
                                                <td width="60%" style="color:#333333; font-size:14px; font-weight:600;">{{ $invoice['billing_type'] }}</td>
                                            </tr>
                                            <tr>
                                                <td style="color:#666666; font-size:14px;">Billing Frequency:</td>
                                                <td style="color:#333333; font-size:14px; font-weight:600;">{{ $invoice['billing_frequency'] }}</td>
                                            </tr>
                                            @if($invoice['invoice_notes'])
                                            <tr>
                                                <td style="color:#666666; font-size:14px; vertical-align:top;">Notes:</td>
                                                <td style="color:#333333; font-size:14px;">{{ $invoice['invoice_notes'] }}</td>
                                            </tr>
                                            @endif
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Amount Breakdown -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:30px;">
                                <tr>
                                    <td>
                                        <h3 style="color:#333333; margin:0 0 15px 0; font-size:16px;">💰 Amount Breakdown</h3>
                                        <table width="100%" cellpadding="10" cellspacing="0" style="border:1px solid #e5e7eb; border-radius:8px;">
                                            <tr>
                                                <td style="color:#666666; font-size:14px; border-bottom:1px solid #e5e7eb;">Subtotal:</td>
                                                <td style="color:#333333; font-size:14px; font-weight:600; border-bottom:1px solid #e5e7eb; text-align:right;">${{ number_format($invoice['total_amount'], 2) }}</td>
                                            </tr>
                                            <tr>
                                                <td style="color:#666666; font-size:14px; border-bottom:1px solid #e5e7eb;">Tax ({{ $invoice['tax_percentage'] }}%):</td>
                                                <td style="color:#333333; font-size:14px; font-weight:600; border-bottom:1px solid #e5e7eb; text-align:right;">${{ number_format($taxAmount, 2) }}</td>
                                            </tr>
                                            <tr>
                                                <td style="color:#666666; font-size:14px; border-bottom:1px solid #e5e7eb;">Total Amount:</td>
                                                <td style="color:#333333; font-size:14px; font-weight:600; border-bottom:1px solid #e5e7eb; text-align:right;">${{ number_format($totalAmount, 2) }}</td>
                                            </tr>
                                            @if($paidAmount > 0)
                                            <tr>
                                                <td style="color:#666666; font-size:14px; border-bottom:1px solid #e5e7eb;">Amount Paid:</td>
                                                <td style="color:#10b981; font-size:14px; font-weight:600; border-bottom:1px solid #e5e7eb; text-align:right;">${{ number_format($paidAmount, 2) }}</td>
                                            </tr>
                                            @endif
                                            <tr>
                                                <td style="color:#333333; font-size:16px; font-weight:700;">Amount Due:</td>
                                                <td style="color:#4f46e5; font-size:16px; font-weight:700; text-align:right;">${{ number_format($amountDue, 2) }}</td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Payment Button for Unpaid/Partially Paid Invoices -->
                            @if(($invoice['status'] === 'unpaid' || $invoice['status'] === 'partially_paid') && $invoice['stripe_payment_link'])
                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;">
                                <tr>
                                    <td align="center">
                                        <a href="{{ $invoice['stripe_payment_link'] }}" 
                                           style="background-color:#4f46e5; color:#ffffff; padding:15px 30px; text-decoration:none; border-radius:8px; font-size:16px; font-weight:600; display:inline-block; text-align:center;">
                                            💳 Pay Invoice Now
                                        </a>
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center" style="padding-top:10px;">
                                        <p style="color:#666666; font-size:12px; margin:0;">
                                            Secure payment processed by Stripe
                                        </p>
                                    </td>
                                </tr>
                            </table>
                            @endif

                            <!-- Notes -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td style="background-color:#fef3cd; border-left:4px solid #f59e0b; padding:15px; border-radius:4px;">
                                        <p style="color:#92400e; margin:0; font-size:14px; line-height:1.4;">
                                            <strong>📝 Important:</strong> Please review the attached PDF invoice for complete details. 
                                            For any questions about this invoice, contact our billing department.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color:#f9fafc; text-align:center; padding:20px; border-top:1px solid #e5e7eb;">
                            <p style="font-size:12px; color:#777777; margin:0 0 10px 0;">
                                &copy; {{ date('Y') }} Trackforce. All rights reserved.
                            </p>
                            <p style="font-size:12px; color:#777777; margin:0;">
                                This is an automated email. Please do not reply to this message.
                            </p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>

</body>
</html>
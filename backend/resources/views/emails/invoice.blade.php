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
                            <p style="color:#4f46e5; font-weight:600; margin-top:0;text-align:center;">Invoice Notification</p>

                            <p style="margin:10px 0; text-align:center;">Dear <strong>{{ $invoice['c_name'] ?? 'Valued Customer' }}</strong>,</p>

                            <p style="margin:10px 0; text-align:center;">Please find your invoice details below. Thank you for your business!</p>

                                                    <!-- Amount Due Section -->
                                        <table width="100%" cellpadding="15" cellspacing="0" border="0" style="background-color:#ffffff; border-radius:6px; margin:15px 0; border:1px solid #e5e7eb;">
                                            <tr>
                                                <td width="60%" style="vertical-align:middle;">
                                                    <p style="margin:0 0 5px 0; color:#666; font-size:14px;">Amount Due</p>
                                                    <p style="margin:0; font-size:28px; font-weight:700; color:#1e66e9;">${{ number_format($amountDue ?? 0, 2) }}</p>
                                                    <p style="margin:5px 0 0 0; color:#666; font-size:12px;">Due Date: {{ isset($invoice['due_date']) ? date('M d, Y', strtotime($invoice['due_date'])) : '--/--/----' }}</p>
                                                </td>
                                                <td width="40%" style="vertical-align:middle; text-align:center;">
                                                    @if(!empty($stripePaymentLink))
                                                        <a href="{{ $stripePaymentLink }}" 
                                                        style="background-color: #007bff; color: white; padding: 12px 24px; 
                                                                text-decoration: none; border-radius: 4px; font-size: 16px;
                                                                display: inline-block;">
                                                            Pay Now
                                                        </a>
                                                        <p style="margin:10px 0 0 0; color:#666; font-size:12px;">
                                                            Secure payment via Stripe
                                                        </p>
                                                    @else
                                                        <p style="margin:0; color:#666; font-size:14px;">
                                                            Please contact us for payment instructions.
                                                        </p>
                                                    @endif
                                                </td>
                                            </tr>
                                        </table>

                                        <!-- Billing Details Table -->
                                        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;">
                                            <tr>
                                                <td>
                                                    <p style="margin:0 0 10px 0; font-weight:600; color:#333;">Billing Details</p>
                                                    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #e5e7eb; border-radius:6px; overflow:hidden;">
                                                        <thead>
                                                            <tr style="background-color:#f3f4f6;">
                                                                <th style="padding:12px 16px; text-align:left; font-weight:600; color:#111827; border-bottom:1px solid #e5e7eb;">Billing Type</th>
                                                                <th style="padding:12px 16px; text-align:left; font-weight:600; color:#111827; border-bottom:1px solid #e5e7eb;">Frequency</th>
                                                                <th style="padding:12px 16px; text-align:left; font-weight:600; color:#111827; border-bottom:1px solid #e5e7eb;">Amount</th>
                                                                <th style="padding:12px 16px; text-align:left; font-weight:600; color:#111827; border-bottom:1px solid #e5e7eb;">Total</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            <tr>
                                                                <td style="padding:12px 16px; border-bottom:1px solid #e5e7eb;">{{ isset($invoice['billing_type']) ? str_replace('_', ' ', ucwords($invoice['billing_type'])) : '-' }}</td>
                                                                <td style="padding:12px 16px; border-bottom:1px solid #e5e7eb;">{{ isset($invoice['billing_frequency']) ? str_replace('_', ' ', ucwords($invoice['billing_frequency'])) : '-' }}</td>
                                                                <td style="padding:12px 16px; border-bottom:1px solid #e5e7eb;">${{ number_format($invoice['total_amount'] ?? 0, 2) }}</td>
                                                                <td style="padding:12px 16px; border-bottom:1px solid #e5e7eb;">${{ number_format($invoice['total_amount'] ?? 0, 2) }}</td>
                                                            </tr>
                                                        </tbody>
                                                    </table>
                                                </td>
                                            </tr>
                                        </table>

                                        <!-- Totals -->
                                        <table width="100%" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td align="right">
                                                    <table cellpadding="0" cellspacing="0" border="0" style="display:inline-block;">
                                                        <tr>
                                                            <td style="padding:4px 0; text-align:right; color:#666;">Subtotal:</td>
                                                            <td style="padding:4px 0 4px 15px; text-align:right; color:#333;">${{ number_format($invoice['total_amount'] ?? 0, 2) }}</td>
                                                        </tr>
                                                        <tr>
                                                            <td style="padding:4px 0; text-align:right; color:#666;">Tax:</td>
                                                            <td style="padding:4px 0 4px 15px; text-align:right; color:#333;">${{ number_format($taxAmount ?? 0, 2) }}</td>
                                                        </tr>
                                                        @if($paidAmount > 0)
                                                        <tr>
                                                            <td style="padding:4px 0; text-align:right; color:#666;">Amount Paid (-):</td>
                                                            <td style="padding:4px 0 4px 15px; text-align:right; color:#10b981;">${{ number_format($paidAmount ?? 0, 2) }}</td>
                                                        </tr>
                                                        @endif
                                                        <tr>
                                                            <td style="padding:8px 0; text-align:right; font-weight:600; color:#333; border-top:1px solid #e5e7eb;">Grand Total:</td>
                                                            <td style="padding:8px 0 8px 15px; text-align:right; font-weight:600; color:#333; border-top:1px solid #e5e7eb;">${{ number_format($totalAmount ?? 0, 2) }}</td>
                                                        </tr>
                                                    </table>
                                                </td>
                                            </tr>
                                        </table>

                                        <!-- Notes -->
                                        @if(isset($invoice['invoice_notes']) && $invoice['invoice_notes'])
                                        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;">
                                            <tr>
                                                <td style="background-color:#fef3cd; border-left:4px solid #f59e0b; padding:15px; border-radius:4px;">
                                                    <p style="margin:0; color:#92400e; font-size:14px; line-height:1.4;">
                                                        <strong>Notes:</strong><br>
                                                        {!! nl2br($invoice['invoice_notes']) !!}
                                                    </p>
                                                </td>
                                            </tr>
                                        </table>
                                        @endif

                                    </td>
                                </tr>
                            </table>

                            <p style="margin:20px 0 10px 0; text-align:center; color:#666; font-size:14px;">
                                If you have any questions about this invoice, please contact our support team.
                            </p>
                            
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color:#f9fafc; text-align:center; padding:20px; border-top:1px solid #e5e7eb;">
                            <p style="font-size:12px; color:#777777; margin:0;">
                                &copy; {{ date('Y') }} {{ env('APP_NAME') ?? 'Arches CRM' }}. All rights reserved.
                            </p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>

</body>
</html>
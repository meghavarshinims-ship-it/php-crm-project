<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Payment Confirmation</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #4CAF50; color: white; padding: 20px; text-align: center; }
        .content { background: #f9f9f9; padding: 20px; }
        .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
        .success-badge { background: #4CAF50; color: white; padding: 10px 20px; border-radius: 5px; display: inline-block; }
        .amount { font-size: 18px; font-weight: bold; color: #4CAF50; }
        .details { width: 100%; border-collapse: collapse; margin: 20px 0; }
        .details td { padding: 10px; border-bottom: 1px solid #ddd; }
        .details td:first-child { font-weight: bold; width: 40%; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Payment Confirmation</h1>
            <div class="success-badge">
                ✅ Payment Successful
            </div>
        </div>
        
        <div class="content">
            <p>Dear {{ $data['company_name'] }},</p>
            
            <p>We are pleased to inform you that your payment has been processed successfully. Thank you for your prompt payment!</p>
            
            <table class="details">
                <tr>
                    <td>Invoice Number:</td>
                    <td>#{{ $data['invoice_id'] }}</td>
                </tr>
                <tr>
                    <td>Payment Date:</td>
                    <td>{{ $data['payment_date'] }}</td>
                </tr>
                <tr>
                    <td>Transaction ID:</td>
                    <td>{{ $data['transaction_id'] }}</td>
                </tr>
                <tr>
                    <td>Amount Paid:</td>
                    <td class="amount">${{ $data['amount_paid'] }}</td>
                </tr>
                <tr>
                    <td>Total Paid to Date:</td>
                    <td>${{ $data['total_paid'] }}</td>
                </tr>
                <tr>
                    <td>Invoice Total:</td>
                    <td>${{ $data['total_amount'] }}</td>
                </tr>
                <tr>
                    <td>Remaining Balance:</td>
                    <td>${{ $data['remaining_balance'] }}</td>
                </tr>
                <tr>
                    <td>Payment Method:</td>
                    <td>{{ $data['payment_method'] }}</td>
                </tr>
                <tr>
                    <td>Invoice Status:</td>
                    <td>
                        <strong>{{ ucfirst(str_replace('_', ' ', $data['invoice_status'])) }}</strong>
                        @if($data['is_fully_paid'])
                            🎉 Fully Paid
                        @endif
                    </td>
                </tr>
            </table>
            
            @if(!$data['is_fully_paid'])
            <p>
                <strong>Note:</strong> Your invoice has a remaining balance of ${{ $data['remaining_balance'] }}. 
                You can make additional payments at any time.
            </p>
            @else
            <p>
                <strong>Congratulations!</strong> Your invoice has been fully paid. Thank you for your business!
            </p>
            @endif
            
            <p>If you have any questions about this payment or your invoice, please don't hesitate to contact us.</p>
            
            <p>Best regards,<br>Your Billing Team</p>
        </div>
        
        <div class="footer">
            <p>This is an automated message. Please do not reply to this email.</p>
        </div>
    </div>
</body>
</html>
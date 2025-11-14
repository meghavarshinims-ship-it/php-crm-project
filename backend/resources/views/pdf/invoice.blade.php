<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Invoice #{{ $invoice['id'] }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; margin: 0; padding: 20px; }
        .header { text-align: center; margin-bottom: 30px; }
        .invoice-info { margin-bottom: 20px; }
        .totals { margin-top: 20px; text-align: right; }
        table { width: 100%; border-collapse: collapse; }
        th, td { text-align: left; padding: 8px; border: 1px solid #ddd; }
    </style>
</head>
<body>
    <div class="header">
     
       
        <h1>INVOICE</h1>
       
    </div>
   
    <div class="invoice-info">
        <p><strong>Invoice# :</strong> {{ $invoice->id }}</p>
        <p><strong>Bill To:</strong> {{ $clientName }}</p>
         <p><strong>Paid Date:</strong> {{ $invoice->created_at->format('m/d/Y') }}</p>
       <p><strong>Due Date:</strong> {{ \Carbon\Carbon::parse($invoice->due_date)->format('m/d/Y') }}</p>
    </div>
   
    <table>
        <thead>
            <tr>
                <th>Description</th>
                <th>Amount</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td>{{ $invoice->billing_type }} - {{ $invoice->billing_frequency }}</td>
                <td>${{ number_format($invoice->total_amount, 2) }}</td>
            </tr>
        </tbody>
    </table>
   
    <div class="totals">
        <p>Subtotal: ${{ number_format($invoice->total_amount, 2) }}</p>
        <p>Tax: ${{ number_format($taxAmount, 2) }}</p>
        <p>Total: ${{ number_format($totalAmount, 2) }}</p>
        <p><strong>Amount Due: ${{ number_format($amountDue, 2) }}</strong></p>
    </div>
</body>
</html>
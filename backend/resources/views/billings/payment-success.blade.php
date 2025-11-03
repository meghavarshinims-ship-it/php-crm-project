<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Payment Successful - TrackForce 360</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">

  <!-- Google Fonts -->
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
  <!-- Bootstrap Icons (for icons only) -->
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.5/font/bootstrap-icons.css" rel="stylesheet">

  <style>
    body {
      font-family: 'Inter', sans-serif;
      background-color: #f8f9fa;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
    }

    .card {
      background-color: #fff;
      border-radius: 16px;
      padding: 30px;
      max-width: 450px;
      width: 90%;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.08);
      text-align: center;
    }

    .logo-img {
      max-height: 60px;
      margin-bottom: 20px;
    }

    .success-icon {
      font-size: 60px;
      color: #1e66e9;
      margin-bottom: 20px;
    }

    h4 {
      font-size: 24px;
      font-weight: 700;
      margin-bottom: 10px;
      color: #1e66e9;
    }

    .text-muted {
      font-size: 15px;
      color: #6c757d;
    }

    .message {
      font-size: 18px;
      color: #1e66e9;
      font-weight: 500;
      margin-top: 15px;
      margin-bottom: 20px;
    }

    .btn-brand {
      background-color: #1e66e9;
      color: #fff;
      font-weight: 600;
      padding: 12px 20px;
      width: 100%;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      transition: background-color 0.3s ease;
    }

    .btn-brand:hover {
      background-color: #155ccf;
    }

    footer {
      margin-top: 20px;
      font-size: 14px;
      color: #6c757d;
      text-align: center;
    }

    .payment-details {
      background: #f8f9fa;
      border-radius: 8px;
      padding: 15px;
      margin: 20px 0;
      text-align: left;
    }

    .payment-details p {
      margin: 5px 0;
      font-size: 14px;
    }
  </style>
</head>

<body>
  <div class="card">
    <a href="javascript:void(0);">
      <img src="{{ url('images/logo-lg-light.png') }}" alt="Company Logo" class="logo-img">
    </a>

    @if(($status ?? '') === 'succeeded')
      <div class="success-icon">
        <i class="bi bi-check-circle-fill"></i>
      </div>

      <h4>Payment Successful!</h4>
      <p class="text-muted">🎉 Thank you for your payment.</p>

      <div class="payment-details">
        <p><strong>Transaction ID:</strong> {{ $payment_intent ?? 'N/A' }}</p>
        <p><strong>Invoice ID:</strong> #{{ str_pad($invoice_id, 4, '0', STR_PAD_LEFT) }}</p>
        <p><strong>Date:</strong> {{ now()->format('F j, Y') }}</p>
      </div>

      <div class="message">
        Your transaction was completed successfully.
      </div>

      <button class="btn-brand" onclick="window.location.href='{{ config('app.tenant_url', url('/')) }}'">
        Go to Home
      </button>
    @else
      <div class="success-icon" style="color: #dc3545;">
        <i class="bi bi-x-circle-fill"></i>
      </div>

      <h4 style="color: #dc3545;">Payment Failed</h4>
      <p class="text-muted">❌ Your payment could not be processed.</p>

      <button class="btn-brand" onclick="window.location.href='{{ config('app.tenant_url', url('/')) }}'">
        Go to Home
      </button>
    @endif
  </div>

  <footer>
    &copy; <script>document.write(new Date().getFullYear())</script> TrackForce 360. All rights reserved.
  </footer>
</body>
</html>
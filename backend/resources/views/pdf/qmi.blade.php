<!DOCTYPE html>
<html>

<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <title>Property Details - {{ $title }}</title>
    <style>
        body {
            font-family: 'Helvetica', Arial, sans-serif;
            margin: 0;
            padding: 30px;
            color: #000;
        }

        .page-break {
            page-break-before: always;
        }

        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 15px;
        }

        .title {
            font-size: 32px;
            font-weight: bold;
            margin-bottom: 2px;
        }

        .address {
            font-size: 12px;
            margin-bottom: 4px;
        }

        .full-address {
            font-size: 10px;
            color: #666;
            margin-bottom: 12px;
        }

        .logo {
            width: 120px;
            height: 50px;
            object-fit: contain;
        }

        .logo-placeholder {
            width: 120px;
            height: 50px;
            background-color: #444CE7;
            display: flex;
            justify-content: center;
            align-items: center;
            color: white;
            font-size: 12px;
            font-weight: bold;
            border-radius: 4px;
        }

        .image {
            width: 100%;
            height: 300px;
            object-fit: cover;
            border-radius: 4px;
            margin-bottom: 12px;
        }

        .price {
            font-size: 36px;
            font-weight: bold;
            color: #444CE7;
            margin-bottom: 30px;
        }

        .table {
            width: 100%;
        }

        .table-row {
            display: flex;
            gap: 10px;
            margin-bottom: 10px;
        }

        .table-col {
            width: 25%;
            padding: 6px;
            border-radius: 4px;
            background: #F9F9FF;
        }

        .no-image {
            width: 100%;
            height: 300px;
            display: flex;
            justify-content: center;
            align-items: center;
            background: #f5f5f5;
            border-radius: 4px;
            color: #666;
            font-style: italic;
            border: 1px dashed #ccc;
        }

        /* Floor Plan Styles */
        .floor-plans-section {
            margin-top: 40px;
        }

        .floor-plan-title {
            font-size: 24px;
            font-weight: bold;
            text-align: center;
            margin-bottom: 20px;
            color: #2563eb;
        }

        .floor-plan-item {
            margin-bottom: 30px;
            page-break-inside: avoid;
        }

        .floor-plan-label {
            font-size: 18px;
            font-weight: bold;
            text-align: center;
            margin-bottom: 10px;
            padding: 10px;
            background: #f0f9ff;
            border-radius: 6px;
        }

        .floor-plan-image {
            width: 100%;
            height: 400px;
            object-fit: contain;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            background: #f8fafc;
        }

        .no-floor-plan-image {
            width: 100%;
            height: 400px;
            display: flex;
            justify-content: center;
            align-items: center;
            background: #f8fafc;
            border-radius: 8px;
            color: #666;
            font-style: italic;
            border: 2px dashed #cbd5e1;
        }

        /* Footer Styles */
        .footer {
            margin-top: 40px;
            padding: 20px;
            background: #f8fafc;
            border-radius: 8px;
            border: 1px solid #e5e7eb;
        }

        .footer-content {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 10px;
        }

        .company-info {
            text-align: right;
        }

        .company-name {
            font-size: 16px;
            font-weight: bold;
            color: #000;
        }

        .website {
            font-size: 12px;
            color: #666;
        }

        .disclaimer {
            font-size: 9px;
            color: #666;
            text-align: center;
            line-height: 1.3;
            margin-top: 10px;
            padding-top: 10px;
            border-top: 1px solid #e5e7eb;
        }
    </style>
</head>

<body>
    <!-- Cover Page -->
    <div class="page">
        <div class="header">
            <div>
                <h1 class="title">{{ $title }}</h1>
                <p class="address">{{ $address }}</p>
                <p class="full-address">{{ $city }}, {{ $state }}, {{ $country }} {{ $zipCode }}
                </p>
            </div>
            <div>
                @if ($businessLogo)
                    <img src="{{ $businessLogo }}" class="logo" alt="Company Logo">
                @else
                @endif
            </div>
        </div>

        @if ($mainImage && file_exists($mainImage))
            <img src="{{ $mainImage }}" class="image">
        @else
            <div class="no-image">
                No Image Available
            </div>
        @endif

        <div class="price">{{ $price }}</div>

        <div class="table">
            <div class="table-row">
                <div class="table-col">
                    <strong>Lot Number:</strong> {{ $lotNumber }}
                </div>
                <div class="table-col">
                    <strong>Total Sq Ft:</strong> {{ $totalSqFt }}
                </div>
                <div class="table-col">
                    <strong>Style:</strong> {{ $style }}
                </div>
            </div>
            <div class="table-row">
                <div class="table-col">
                    <strong>Garages:</strong> {{ $garages }}
                </div>
                <div class="table-col">
                    <strong>Home Design:</strong> {{ $homeDesign }}
                </div>
                <div class="table-col">
                    <strong>Bed/Bath:</strong> {{ $bedBath }}
                </div>
            </div>
        </div>

        <!-- Footer on first page -->
        <div class="footer">
            <div class="footer-content">
                @if ($businessLogo)
                    <img src="{{ $businessLogo }}" class="logo" alt="Company Logo">
                @else
                @endif
                <div class="company-info">
                    <div class="company-name">SKAD IT Solutions</div>
                    <div class="website">skaditsolutions.com</div>
                </div>
            </div>
            <div class="disclaimer">
                *Information is reliable, but not guaranteed. Buyer to verify all information.
            </div>
        </div>
    </div>

    <!-- Floor Plans Page (only if there are floor plans) -->
    @if (isset($floorPlans) && count($floorPlans) > 0)
        <div class="page-break">
            <div class="header">
                <div>
                    <h1 class="title">Floor Plans - {{ $title }}</h1>
                </div>
                <div>
                    @if ($businessLogo)
                        <img src="{{ $businessLogo }}" class="logo" alt="Company Logo">
                    @else
                    @endif
                </div>
            </div>

            <div class="floor-plans-section">
                @foreach ($floorPlans as $index => $plan)
                    <div class="floor-plan-item">
                        <div class="floor-plan-label">{{ $plan['label'] }}</div>

                        @if ($plan['imageUrl'] && file_exists($plan['imageUrl']))
                            <img src="{{ $plan['imageUrl'] }}" class="floor-plan-image" alt="{{ $plan['label'] }}">
                        @else
                            <div class="no-floor-plan-image">
                                No Floor Plan Image Available
                            </div>
                        @endif
                    </div>
                @endforeach
            </div>

            <!-- Footer on floor plans page -->
            <div class="footer">
                <div class="footer-content">
                    @if ($businessLogo)
                        <img src="{{ $businessLogo }}" class="logo" alt="Company Logo">
                    @else
                    @endif
                    <div class="company-info">
                        <div class="company-name">SKAD IT Solutions</div>
                        <div class="website">skaditsolutions.com</div>
                    </div>
                </div>
                <div class="disclaimer">
                    *Information is reliable, but not guaranteed. Buyer to verify all information.
                </div>
            </div>
        </div>
    @endif
</body>

</html>

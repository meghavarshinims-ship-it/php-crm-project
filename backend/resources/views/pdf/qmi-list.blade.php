<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>QMI Gallery - {{ $businessName ?? 'Company' }}</title>
    <style>
        @page {
            size: A4;
            margin: 5mm;
            padding: 0;
        }

        body {
            font-family: DejaVu Sans, sans-serif;
            color: #111;
            font-size: 13px;
            margin: 0;
            padding: 0;
        }

        .main-content {
            width: 100%;
            margin: 0 auto;
        }

        .logo-img {
            max-height: 80px;
            width: auto;
            object-fit: contain;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 15px;
            page-break-inside: auto;
        }

        td {
            vertical-align: top;
            padding: 6px 8px;
        }

        .img-container {
            max-height: 260px;
            overflow: hidden;
        }

        .image-cell {
            width: 50%;
            padding-right: 5px;
            text-align: center;
            vertical-align: middle;
            padding-left: 0;
            max-height: 200px;
        }

        .image-cell img {
            width: 100%;
            max-height: 100%;
            height: auto;
            display: block;
            object-fit: contain;
        }

        .info-cell {
            width: 50%;
            padding-right: 0;
        }

        .lot-title {
            font-size: 15px;
            font-weight: bold;
            margin-bottom: 3px;
        }

        .address {
            font-size: 12px;
            margin-bottom: 10px;
        }

        .price {
            color: #E31E24;
            font-weight: bold;
            font-size: 14px;
            margin-bottom: 10px;
        }

        .spec-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
        }

        .spec-table td {
            padding: 2px 4px;
        }

        .label {
            font-weight: bold;
            width: 45%;
        }

        .value {
            width: 55%;
        }

        .info-cell tr td {
            padding-top: 5px;
        }

        tr:not(:first-child) td {
            border-top: 1px solid #ccc;
        }

        .info-cell tr:first-child td {
            border-top: 1px solid #ccc;
        }

        .info-cell tr:not(:first-child) td {
            border-top: 1px solid #fff;
        }

        /* ✅ Added for dynamic page breaks */
        tr {
            page-break-inside: avoid;
            /* keep image + info together */
            page-break-after: auto;
            /* allow natural page flow */
        }

        .header-info {
            text-align: center;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 1px solid #ccc;
        }

        .header-title {
            font-size: 24px;
            font-weight: bold;
            margin: 10px 0;
        }

        .header-subtitle {
            font-size: 14px;
            color: #666;
        }

        .summary {
            margin: 10px 0;
            padding: 8px;
            background: #f5f5f5;
            border-radius: 4px;
            font-size: 12px;
        }
    </style>
</head>

<body>
    <div class="main-content">
        <table style="width:100%; border-collapse: collapse; margin-bottom: 10px; border-bottom: 1px solid #ccc;">
            <tr>
                <!-- Left: Logo -->
                <td style="width: 75%; vertical-align: middle;">
                    @if ($businessLogo)
                        <img src="{{ $businessLogo }}" alt="Logo" class="logo-img">
                    @endif
                </td>

                <!-- Right: Agent Name, Email, Phone -->
                <td style="width: 25%; text-align: left; vertical-align: middle;">
                    <div style="font-weight:bold; color:#000;">{{ $agentName ?? '' }}</div>
                    <div
                        style="font-size:13px; color:#000; margin-top:4px; display:flex; align-items:center; justify-content:flex-end;">
                        <img src="{{ asset('images/email.png') }}" alt="Phone"
                            style="width:15px; height:12px; margin-right:4px; margin-top:4px; vertical-align:top;">
                       <span style="display:inline-block; max-width:160px; word-wrap:break-word; overflow-wrap:break-word; vertical-align:top;">{{ $agentEmail ?? '' }}</span>
                    </div>
                    <div
                        style="font-size:13px; color:#000; margin-top:4px;  display:flex; align-items:center; justify-content:flex-end;  margin-bottom: 10px;">
                        <!-- Inline phone SVG icon -->
                        <img src="{{ asset('images/phone.png') }}" alt="Phone"
                            style="width:12px; height:12px; margin-right:4px;  margin-top:4px;vertical-align:top;">
                        <span style="display:inline-block; max-width:160px; word-wrap:break-word; overflow-wrap:break-word; vertical-align:top;">{{ $agentPhone ?? '' }}</span>
                    </div>
                </td>
            </tr>

        </table>
        <table>
            @foreach ($lots as $index => $lot)
                <tr style="border-bottom: 1px solid #ccc;">
                    <td class="image-cell">
                        <div class="img-container">
                            @if ($lot['mainImage'])
                                <img src="{{ $lot['mainImage'] }}"
                                    alt="{{ $lot['community_name'] }} - {{ $lot['lot_number'] }}">
                            @else
                                <img src="{{ $businessLogo }}" alt="Default Property Image">
                            @endif
                        </div>
                    </td>
                    <td class="info-cell">
                        <div class="lot-title">{{ strtoupper($lot['community_name']) }}, LOT {{ $lot['lot_number'] }}
                        </div>
                        <div class="address">
                            {{-- @if ($lot['address'])
                                {{ $lot['address'] }}, {{ $lot['city'] }}, {{ $lot['state'] }}
                                {{ $lot['zipCode'] }}
                            @else
                                {{ $lot['city'] }}, {{ $lot['state'] }} {{ $lot['zipCode'] }}
                            @endif --}}
                        </div>
                        <div class="price">{{ $lot['price'] }}</div>
                        <table class="spec-table">
                            <tr>
                                <td class="label">Home Design</td>
                                <td class="value">{{ $lot['homeDesign'] }}</td>
                            </tr>
                            <tr>
                                <td class="label">Style</td>
                                <td class="value">{{ $lot['style'] }}</td>
                            </tr>
                            <tr>
                                <td class="label">Sq Ft</td>
                                <td class="value">{{ $lot['totalSqFt'] }}</td>
                            </tr>
                            <tr>
                                <td class="label">Bed / Bath</td>
                                <td class="value">{{ $lot['bedBath'] }}</td>
                            </tr>
                            <tr>
                                <td class="label">Garages</td>
                                <td class="value">{{ $lot['garages'] }}</td>
                            </tr>
                            <tr>
                                <td class="label">Status</td>
                                <td class="value">{{ $lot['status'] }}</td>
                            </tr>
                        </table>
                    </td>
                </tr>
                <!-- Add page break after every 2 lots to prevent overcrowding -->
                {{--   @if (($index + 1) % 2 == 0 && $index + 1 < count($lots))
                    <tr style="page-break-after: always;"></tr>
                @endif --}}
            @endforeach
        </table>
    </div>
</body>

</html>

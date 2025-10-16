<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <title>{{ $title ?? 'Property Details' }}</title>
    <style>
        @page {
            size: A4;
            margin: 5mm;
            padding: 0;
        }

        body {
            margin: 0;
            padding: 0;
            font-family: Arial, sans-serif;
            background: #fff;
        }

        .page {
            width: 100%;
            /* height: 297mm; */
            margin: 0 auto;
            position: relative;
            overflow: hidden;
        }

        .page:not(:last-child) {
            page-break-after: always;
        }

        /* PAGE 1 STYLES */
        .page-1 {
            background: #fff;
            color: white;
        }

        .hero-container {
            width: 100%;
            height: 110mm;
            position: relative;
            margin: 0 auto;
            border-bottom: 1px solid #ccc;
            overflow: hidden;
            text-align: center;
        }

        .hero {
            max-width: 100%;
            max-height: 110mm;
            width: auto;
            height: auto;
            object-fit: contain;
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            display: block;
            margin: 0 auto;
        }

        .content-section {
            padding: 5mm 5mm 0mm 5mm;
        }

        .title {
            font-size: 28px;
            font-weight: bold;
            margin: 0 0 10px 0;
            color: #111322;
        }

        .description {
            font-size: 14px;
            line-height: 1.6;
            margin: 15px 0 15px 0;
            color: #111322;
        }

        .location {
            font-size: 16px;
            color: #111322;
            margin: 0;
        }

        .footer {
            position: absolute;
            bottom: 10mm;
            left: 15mm;
            right: 15mm;
        }

        .logo-container {
            text-align: right;
            margin-bottom: 3mm;
        }

        .logo-img {
            width: 100px;
            height: auto;
        }

        .disclaimer {
            font-size: 9px;
            color: #aaa;
            line-height: 1.3;
        }

        /* PAGE 2 STYLES */
        .page-2 {
            background: #fff;
            color: white;
        }

        .page-2-content {
            padding: 10mm 5mm;
            /* height: 120mm; */
        }

        .plan-description {
            font-size: 14px;
            line-height: 1.6;
            margin: 0 0 20px 0;
        }

        .lot-info-section h2 {
            font-size: 20px;
            margin: 0 0 15px 0;
            color: #111322;
        }

        .lot-info {
            font-size: 14px;
            line-height: 1.8;
            padding-left: 20px;
            margin: 0;
            color: #111322;
        }

        .highlight {
            font-weight: bold;
        }

        /* .interior-container {
            position: absolute;
            bottom: 0;
            left: 0;
            right: 0;
            height: 140mm;
            padding: 0 0mm;
            overflow: hidden;
            text-align: center;
        }

        .interior {
            position: absolute;
            top: 50%;
            left: 50%;
            max-width: 100%;
            max-height: 100%;
            transform: translate(-50%, -50%);
            object-fit: contain;
            border-radius: 8px 8px 0 0;
        } */

        /* FLOOR PLANS PAGE - FULL WIDTH */
        .floor-page {
            background: white;
            color: #111322;
            padding: 10mm 0;
        }

        .floor-heading {
            font-size: 24px;
            font-weight: bold;
            text-align: center;
            margin: 0 0 10mm 0;
            color: #111322;
            padding: 0 10mm;
        }

        .floor-plan-table {
            width: 100%;
            border-collapse: separate;
            border-spacing: 5mm 5mm;
            table-layout: fixed;
            margin: 0;
            padding: 0;
        }

        .image-cell {
            width: 50%;
            vertical-align: top;
            text-align: center;
            padding: 2mm;
            box-sizing: border-box;
        }

        .header-cell {
            font-weight: bold;
            font-size: 14px;
            color: #111322;
            margin: 0 0 3mm 0;
            padding: 0;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 100%;
        }

        .floor-plan-image {
            width: 100%;
            height: auto;
            display: block;
            margin: 0 auto;
        }

        /* UTILITY STYLES */
        .no-image {
            width: 100%;
            height: 100%;
            display: flex;
            justify-content: center;
            align-items: center;
            background: #f5f5f5;
            color: #666;
            font-style: italic;
            border: 1px dashed #ccc;
        }

        .logo-placeholder {
            display: inline-block;
            width: 100px;
            height: 40px;
            background: #444;
            color: white;
            text-align: center;
            line-height: 40px;
            border-radius: 4px;
            font-size: 12px;
        }

        .truncate-text {
            display: -webkit-box;
            -webkit-line-clamp: 8;
            -webkit-box-orient: vertical;
            overflow: hidden;
            text-overflow: ellipsis;
            line-height: 1.6;
            max-height: 12.8em;
            color: #111322;
        }
    </style>
</head>

<body>
    @php
        // Helper functions as closures to avoid function redeclaration
        $truncateText = function ($text, $maxLength = 720) {
            if (strlen($text) > $maxLength) {
                return substr($text, 0, $maxLength) . '...';
            }
            return $text;
        };
        $truncateFloorTitle = function ($title, $maxLength = 25) {
            if (strlen($title) > $maxLength) {
                return substr($title, 0, $maxLength) . '...';
            }
            return $title;
        };
        $formatFloatValue = function ($value) {
            if ($value === null || $value === '') {
                return '';
            }
            $floatValue = floatval($value);
            $truncated = floor($floatValue * 100) / 100;
            $str = (string) $truncated;
            if (strpos($str, '.') !== false && substr($str, -1) === '0') {
                $str = rtrim(rtrim($str, '0'), '.');
            }
            return $str;
        };
        if ($mainImage == '') {
            $mainImage = $businessLogo;
        }
        $hasMainImage = !empty($mainImage);
        $hasFloorPlans = false;
        $availableFloorPlans = [];
        if (isset($floorPlans) && count($floorPlans) > 0) {
            $availableFloorPlans = array_filter($floorPlans, function ($plan) {
                return !empty($plan['imageUrl']);
            });
            $availableFloorPlans = array_slice($availableFloorPlans, 0, 4);
            $hasFloorPlans = count($availableFloorPlans) > 0;
        }
        // Apply truncation to descriptions
        $truncatedDescription = $truncateText($description ?? '', 720);
        $truncatedPlanDescription = $truncateText($planDescription ?? '', 720);
        $hasValidDescription =
            !empty(trim($truncatedDescription ?? '')) && trim($truncatedDescription) !== 'No description available.';
        $hasPlanDescription =
            !empty(trim($truncatedPlanDescription ?? '')) &&
            trim($truncatedPlanDescription) !== 'No description available for this home design.';
        // Build location string - remove any question marks
        $locationParts = array_filter([
            str_replace('?', '', $address ?? ''),
            str_replace('?', '', $city ?? ''),
            str_replace('?', '', $state ?? ''),
            str_replace('?', '', $zipCode ?? ''),
        ]);
        $locationString = implode(', ', $locationParts);
        // Format numeric values
        $formattedTotalSqFt = !empty($totalSqFt) ? $formatFloatValue($totalSqFt) : 'N/A';
        $formattedBedrooms = !empty($bedrooms) ? $formatFloatValue($bedrooms) : 'N/A';
        $formattedBathrooms = !empty($bathrooms) ? $formatFloatValue($bathrooms) : 'N/A';
        $formattedGarages = !empty($garages) ? $formatFloatValue($garages) : 'N/A';
        $formattedBedBath = $formattedBedrooms . ' / ' . $formattedBathrooms;
        $floorPlanRows = [];
        if (count($availableFloorPlans) > 0) {
            $floorPlanRows = array_chunk($availableFloorPlans, 2);
        }
    @endphp
    @if (!$hasMainImage && !$hasFloorPlans)
        <div class="page">
            {{-- Error message commented out --}}
        </div>
    @else
        <!-- PAGE 1 -->
        <div class="page page-1">
            <table style="width:100%; border-collapse: collapse; margin-bottom: 10px; border-bottom: 1px solid #ccc;">
                <tr>
                    <!-- Left: Logo -->
                    <td style="width: 50%; vertical-align: middle;">
                        @if (!empty($businessLogo))
                            <img class="logo-img" src="{{ $businessLogo }}" alt="Logo">
                        @endif
                    </td>

                    <!-- Right: Agent Name, Email, Phone -->
                    <td style="width: 50%; text-align: right; vertical-align: middle;">
                        <div style="font-weight:bold; color:#000;">{{ $agentName ?? 'Agent Name' }}</div>
                        <div style="font-size:13px; color:#000; margin-top:4px; display:flex; align-items:center; justify-content:flex-end;">
                            <img src="{{ asset('images/email.png') }}" alt="Phone" style="width:15px; height:12px; margin-right:4px;">
                            {{ $agentEmail ?? 'email@example.com' }}
                        </div>
                        <div style="font-size:13px; color:#000; margin-top:4px; display:flex; align-items:center; justify-content:flex-end;  margin-bottom: 10px;">
                            <!-- Inline phone SVG icon -->
                            <img src="{{ asset('images/phone.png') }}" alt="Phone" style="width:12px; height:12px; margin-right:4px;">
                            {{ $agentPhone ?? '123-456-7890' }}
                        </div>
                    </td>
                </tr>
            </table>
            <div class="hero-container">
                @if ($hasMainImage)
                    <img class="hero" src="{{ $mainImage }}" alt="Property Image">
                @endif
            </div>
            <div class="content-section">
                <h1 class="title">{{ $title ?? 'Property' }}</h1>
                 @if (!empty($locationString))
                    <p class="location"><span> <img src="{{ asset('images/location.png') }}" alt="Phone" style="width:12px; height:12px; margin-right:4px;"></span>{{ $locationString }}</p>
                @endif
                @if ($hasValidDescription)
                    <div class="description truncate-text">{{ $truncatedDescription }}</div>
                @endif
               
            </div>
            <div class="lot-info-section" style="margin-top: 20px; padding: 0 5mm;">
                <h2 style="margin-bottom:15px;">Community Neighborhoods</h2>
                <table style="width:100%; border-collapse: collapse; font-size:13px; color:#111322;">
                    <tr>
                        <td style="width:25%; font-weight:bold; padding: 7px 0px;">Amenities</td>
                        <td style="width:25%; padding: 7px 0px;">Lorem Ipsum is simply dummy text of the printing and typesetting industry.</td>
                                                    <td style="width:25%; font-weight:bold; padding: 7px 0px;">Education Zone</td>
                                                    <td style="width:25%; padding: 7px 0px;">Lorem Ipsum is simply dummy text of the printing and typesetting industry.</td>
                                                </tr>
                                                <tr>
                                                    <td style="width:25%; font-weight:bold; padding: 7px 0px;">Hospital</td>
                                                    <td style="width:25%; padding: 7px 0px;">Lorem Ipsum is simply dummy text of the printing and typesetting industry.</td>
                                                    <td style="width:25%;font-weight:bold; padding: 7px 0px;">Supermarket</td>
                                                    <td style="width:25%; padding: 7px 0px;">Lorem Ipsum is simply dummy text of the printing and typesetting industry.</td>
                                                </tr>
                                                <tr>
                                                    <td style="width:25%; font-weight:bold; padding: 7px 0px;">Parks</td>
                                                    <td style="width:25%; padding: 7px 0px;">Lorem Ipsum is simply dummy text of the printing and typesetting industry. </td>
                    </tr>
                </table>
            </div>
            <!-- <div class="footer">
                <div class="logo-container">
                    @if (!empty($businessLogo))
                        <img class="logo-img" src="{{ $businessLogo }}" alt="Logo">
                    @endif
                    <p style="color: #aaa; margin: 2px 0; font-size: 13px;">{{ $businessname }}</p>
                </div>
                <div class="disclaimer">
                    *This is an estimate only. This will change based on the buyer.
                </div>
            </div> -->
        </div>
        <!-- PAGE 2 -->
        <div class="page page-2">
            <div class="page-2-content">
                
                <div class="lot-info-section">
                    <h2 style="margin-bottom:15px;">Lot Information</h2>
                    @if ($hasPlanDescription)
                        <div class="plan-description truncate-text">{{ $truncatedPlanDescription }}</div>
                    @endif
                    <table style="width:100%; border-collapse: collapse; font-size:13px; color:#111322;">
                        <tr>
                            <td style="width:25%; font-weight:bold; padding: 7px 0px;">Lot No</td>
                            <td style="width:25%; padding: 7px 0px;">{{ $lotnumber }}</td>
                            <td style="width:25%; font-weight:bold; padding: 7px 0px;">Lot Size</td>
                            <td style="width:25%; padding: 7px 0px;">{{ $formattedTotalSqFt }}</td>
                        </tr>
                        <tr>
                            <td style="width:25%; font-weight:bold; padding: 7px 0px;">Style</td>
                            <td style="width:25%; padding: 7px 0px;">{{ $style ?? 'N/A' }}</td>
                            <td style="width:25%;font-weight:bold; padding: 7px 0px;">Design</td>
                            <td style="width:25%; padding: 7px 0px;">{{ $homeDesign ?? 'N/A' }}</td>
                        </tr>
                        <tr>
                            <td style="width:25%; font-weight:bold; padding: 7px 0px;">Bedrooms / Bathrooms</td>
                            <td style="width:25%; padding: 7px 0px;">{{ $formattedBedBath }}</td>
                            <td style="width:25%; font-weight:bold; padding: 7px 0px;">Garage</td>
                            <td style="width:25%; padding: 7px 0px;">{{ $formattedGarages }}</td>
                        </tr>
                        <tr>
                            <td style="width:25%; font-weight:bold; padding: 7px 0px;">Status</td>
                            <td style="width:25%; padding: 7px 0px;">{{ $status ?? 'Available' }}</td>
                            <td style="width:25%; font-weight:bold; padding: 7px 0px;">Price</td>
                            <td style="width:25%; padding: 7px 0px;">{{ $price }}</td>
                        </tr>
                    </table>
                </div>
            </div>
            <!-- @if ($hasMainImage)
                <div class="interior-container">
                    <img class="interior" src="{{ $mainImage }}" alt="Interior">
                </div>
            @endif -->
        </div>
        <!-- PAGE 3: FLOOR PLANS -->
        @if ($hasFloorPlans)
            <div class="page floor-page" style="page-break-inside: avoid;">
                <div class="floor-plan-section" style="page-break-inside: avoid;">
                    <h3 class="floor-heading" style="margin-bottom:10px;">Floor Plans</h3>
                    <table class="floor-plan-table" style="width:100%; border-collapse:collapse; page-break-inside: avoid;">
                        <tbody>
                            @foreach ($floorPlanRows as $row)
                                <tr style="page-break-inside: avoid;">
                                    @foreach ($row as $plan)
                                        <td class="image-cell" style="text-align:center; padding:10px; page-break-inside: avoid;">
                                            <p class="header-cell" style="font-weight:bold; margin-bottom:6px;">
                                                {{ $truncateFloorTitle($plan['label']) }}
                                            </p>
                                            <img src="{{ $plan['imageUrl'] }}" alt="{{ $plan['label'] }}"
                                                class="floor-plan-image" style="max-width:100%; height:auto;">
                                        </td>
                                    @endforeach

                                    @if (count($row) < 2)
                                        @for ($i = count($row); $i < 2; $i++)
                                            <td class="image-cell" style="padding:10px;"></td>
                                        @endfor
                                    @endif
                                </tr>
                            @endforeach
                        </tbody>
                    </table>
                </div>
            </div>
        @endif
    @endif
</body>

</html>

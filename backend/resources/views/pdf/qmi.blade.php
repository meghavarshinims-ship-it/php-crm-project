<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <title>{{ $title ?? 'Property Details' }}</title>
    <style>
        @page {
            size: A4;
            margin: 0;
        }

        body {
            margin: 0;
            padding: 0;
            font-family: Arial, sans-serif;
            background: #fff;
        }

        .page {
            width: 210mm;
            height: 297mm;
            margin: 0 auto;
            position: relative;
            overflow: hidden;
        }

        .page:not(:last-child) {
            page-break-after: always;
        }

        /* PAGE 1 STYLES */
        .page-1 {
            background: #1C2245;
            color: white;
        }

        .hero-container {
            width: 100%;
            height: 160mm;
            overflow: hidden;
        }

        .hero {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

        .content-section {
            padding: 20mm 15mm 0;
            min-height: 80mm;
        }

        .title {
            font-size: 28px;
            font-weight: bold;
            margin: 0 0 10px 0;
            color: #fff;
        }

        .description {
            font-size: 14px;
            line-height: 1.6;
            margin: 0 0 15px 0;
            color: #fff;
        }

        .location {
            font-size: 16px;
            color: #fff;
            margin: 0;
        }

        /*   .location::before {
            content: "📍 ";
        } */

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
            background: #1C2245;
            color: white;
        }

        .page-2-content {
            padding: 20mm 15mm;
            height: 120mm;
        }

        .plan-description {
            font-size: 14px;
            line-height: 1.6;
            margin: 0 0 20px 0;
        }

        .lot-info-section h2 {
            font-size: 20px;
            margin: 0 0 15px 0;
            color: #fff;
        }

        .lot-info {
            font-size: 14px;
            line-height: 1.8;
            padding-left: 20px;
            margin: 0;
        }

        .highlight {
            font-weight: bold;
        }

        .interior-container {
            position: absolute;
            bottom: 0;
            left: 0;
            right: 0;
            height: 140mm;
            padding: 0 15mm;
        }

        .interior {
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: 8px 8px 0 0;
        }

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
        }
    </style>
</head>

<body>
    @php
        $hasMainImage = $mainImage && file_exists($mainImage);
        $hasFloorPlans = false;
        $availableFloorPlans = [];

        if (isset($floorPlans) && count($floorPlans) > 0) {
            $availableFloorPlans = array_filter($floorPlans, function ($plan) {
                return $plan['imageUrl'] && file_exists($plan['imageUrl']);
            });
            $availableFloorPlans = array_slice($availableFloorPlans, 0, 4);
            $hasFloorPlans = count($availableFloorPlans) > 0;
        }

        // Function to truncate text with ellipsis
        function truncateText($text, $maxLength = 720)
        {
            if (strlen($text) > $maxLength) {
                return substr($text, 0, $maxLength) . '...';
            }
            return $text;
        }

        // Function to truncate floor plan titles
        function truncateFloorTitle($title, $maxLength = 25)
        {
            if (strlen($title) > $maxLength) {
                return substr($title, 0, $maxLength) . '...';
            }
            return $title;
        }

        // Function to format float values
        function formatFloatValue($value)
        {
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
        }

        // Apply truncation to descriptions
        $truncatedDescription = truncateText($description ?? '', 720);
        $truncatedPlanDescription = truncateText($planDescription ?? '', 720);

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
        $formattedTotalSqFt = !empty($totalSqFt) ? formatFloatValue($totalSqFt) : 'N/A';
        $formattedBedrooms = !empty($bedrooms) ? formatFloatValue($bedrooms) : 'N/A';
        $formattedBathrooms = !empty($bathrooms) ? formatFloatValue($bathrooms) : 'N/A';
        $formattedGarages = !empty($garages) ? formatFloatValue($garages) : 'N/A';
        $formattedBedBath = $formattedBedrooms . ' / ' . $formattedBathrooms;

        $floorPlanRows = [];
        if (count($availableFloorPlans) > 0) {
            $floorPlanRows = array_chunk($availableFloorPlans, 2);
        }
    @endphp

    @if (!$hasMainImage && !$hasFloorPlans)
        <div class="page">
            {{--  <div style="padding: 20px; text-align: center; color: red; font-weight: bold;">
                Error: No images available for this property. Cannot generate PDF.
            </div> --}}
        </div>
    @else
        <!-- PAGE 1 -->
        <div class="page page-1">
            <div class="hero-container">
                @if ($hasMainImage)
                    <img class="hero" src="{{ $mainImage }}" alt="Property Image">
                    {{--  @else
                    <div class="no-image">No Image Available</div>
                @endif --}}
                @endif
            </div>

            <div class="content-section">
                <h1 class="title">{{ $title ?? 'Property' }}</h1>
                @if ($hasValidDescription)
                    <div class="description truncate-text">{{ $truncatedDescription }}</div>
                @endif
                @if (!empty($locationString))
                    <p class="location">{{ $locationString }}</p>
                @endif
            </div>

            <div class="footer">
                <div class="logo-container">
                    @if ($businessLogo)
                        <img class="logo-img" src="{{ $businessLogo }}" alt="Logo">
                    @else
                        <div class="logo-placeholder">Company Logo</div>
                    @endif
                    <p style="color: #aaa; margin: 2px 0; font-size: 11px;">skaditsolutions.com</p>
                </div>
                <div class="disclaimer">
                    *This is an estimate only. This will change based on the buyer, interest rate and mortgage term.
                    Does not include closing costs, mortgage insurance and property taxes.
                </div>
            </div>
        </div>

        <!-- PAGE 2 -->
        <div class="page page-2">
            <div class="page-2-content">
                @if ($hasPlanDescription)
                    <div class="plan-description truncate-text">{{ $truncatedPlanDescription }}</div>
                @endif

                <div class="lot-info-section">
                    <h2>Lot Information</h2>
                    <ul class="lot-info">
                        <li>Lot Size: <span class="highlight">{{ $formattedTotalSqFt }} sq. ft.</span></li>
                        {{--  <li>Total Area: <span class="highlight">{{ $formattedTotalSqFt }} sq. ft.</span></li> --}}
                        <li>Style: <span class="highlight">{{ $style ?? 'N/A' }}</span></li>
                        <li>Design: <span class="highlight">{{ $homeDesign ?? 'N/A' }}</span></li>
                        <li>Bedrooms / Bathrooms: <span class="highlight">{{ $formattedBedBath }}</span></li>
                        <li>Garage: <span class="highlight">{{ $formattedGarages }}-car garage</span></li>
                        <li>Status: <span class="highlight">{{ $status ?? 'Available' }}</span></li>
                        @if (!empty($price) && $price !== 'N/A')
                            <li>Price: <span class="highlight">{{ $price }}</span></li>
                        @endif
                    </ul>
                </div>
            </div>

            @if ($hasMainImage)
                <div class="interior-container">
                    <img class="interior" src="{{ $mainImage }}" alt="Interior">
                </div>
            @endif
        </div>

        <!-- PAGE 3: FLOOR PLANS -->
        @if ($hasFloorPlans)
            <div class="page floor-page">
                <h3 class="floor-heading">Floor Plans</h3>
                <table class="floor-plan-table">
                    <tbody>
                        @foreach ($floorPlanRows as $row)
                            <tr>
                                @foreach ($row as $plan)
                                    <td class="image-cell">
                                        <p class="header-cell">{{ truncateFloorTitle($plan['label']) }}</p>
                                        <img src="{{ $plan['imageUrl'] }}" alt="{{ $plan['label'] }}"
                                            class="floor-plan-image">
                                    </td>
                                @endforeach
                                @if (count($row) < 2)
                                    @for ($i = count($row); $i < 2; $i++)
                                        <td class="image-cell"></td>
                                    @endfor
                                @endif
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        @endif
    @endif
</body>

</html>

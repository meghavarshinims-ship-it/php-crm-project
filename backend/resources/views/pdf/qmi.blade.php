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
    </style>
</head>

<body>
    <div class="header">
        <div>
            <h1 class="title">{{ $title }}</h1>
            <p class="address">{{ $address }}</p>
            <p class="full-address">{{ $city }}, {{ $state }}, {{ $country }} {{ $zipCode }}</p>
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
</body>

</html>

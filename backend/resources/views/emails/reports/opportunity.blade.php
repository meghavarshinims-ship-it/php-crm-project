<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; background-color: #f9f9f9; padding: 20px; color: #333;}
        .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 20px; border-radius: 8px;}
        h2 { color: #2a5298; }
        .summary-box { display: flex; justify-content: space-between; background: #eef2f5; padding: 15px; border-radius: 6px; margin-bottom: 20px;}
        .summary-item { text-align: center; }
        .summary-item h3 { margin: 0; font-size: 20px; color: #111;}
        .summary-item p { margin: 0; font-size: 12px; color: #666; text-transform: uppercase;}
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { padding: 10px; border: 1px solid #ddd; text-align: left; }
        th { background: #f4f4f4; }
    </style>
</head>
<body>
    <div class="container">
        <h2>Opportunity Report ({{ $reportData['duration_label'] }})</h2>
        <p><strong>Date Range:</strong> {{ $reportData['start_date'] }} - {{ $reportData['end_date'] }}</p>

        <h3>Summary</h3>
        <div class="summary-box">
            <div class="summary-item"><h3>{{ $reportData['summary']['total_opportunities'] }}</h3><p>Total</p></div>
            <div class="summary-item"><h3>{{ $reportData['summary']['won'] }}</h3><p>Won</p></div>
            <div class="summary-item"><h3>{{ $reportData['summary']['lost'] }}</h3><p>Lost</p></div>
            <div class="summary-item"><h3>{{ $reportData['summary']['in_progress'] }}</h3><p>In Progress</p></div>
        </div>

        <h3>Key Highlights</h3>
        <ul>
            <li><strong>Revenue Closed:</strong> ${{ $reportData['highlights']['revenue_closed'] }}</li>
            <li><strong>Pipeline Value:</strong> ${{ $reportData['highlights']['pipeline_value'] }}</li>
            <li><strong>Conversion Rate:</strong> {{ $reportData['highlights']['conversion_rate'] }}</li>
            <li><strong>Highest Value Opportunity:</strong> ${{ $reportData['highlights']['highest_value'] }}</li>
        </ul>

        <h3>Stage-wise Summary</h3>
        <table>
            <tr>
                <th>Stage</th>
                <th>Deals</th>
                <th>Value</th>
                <th>Avg Days</th>
            </tr>
            @foreach($reportData['stages'] as $stage)
            <tr>
                <td>{{ $stage['stage_name'] }}</td>
                <td>{{ $stage['total_opportunities'] }}</td>
                <td>${{ number_format($stage['total_value'], 2) }}</td>
                <td>{{ $stage['average_days'] }}</td>
            </tr>
            @endforeach
        </table>

        <h3>Top Opportunities</h3>
        <table>
            <tr>
                <th>Opportunity</th>
                <th>Client</th>
                <th>Stage</th>
                <th>Value</th>
                <th>Owner</th>
            </tr>
            @foreach($reportData['top_opportunities'] as $opp)
            <tr>
                <td>{{ $opp['name'] }}</td>
                <td>{{ $opp['client'] }}</td>
                <td>{{ $opp['stage'] }}</td>
                <td>${{ $opp['value'] }}</td>
                <td>{{ $opp['owner'] }}</td>
            </tr>
            @endforeach
        </table>
    </div>
</body>
</html>

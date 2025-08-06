<!DOCTYPE html>
<html>
<head>
    <title>Opportunities Export</title>
    <style>
        body { font-family: sans-serif; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th, td { border: 1px solid #dddddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
    </style>
</head>
<body>
    <h2>Opportunities</h2>
    <table>
        <thead>
            <tr>
                <th>Contact Name</th>
                <th>Email</th>
                <th>Phone No</th>
                <th>Opportunity Name</th>
                <th>Stage</th>
                <th>Status</th>
                <th>Owner</th>
                <th>Follower</th>
                <th>Tags</th>
            </tr>
        </thead>
        <tbody>
            @foreach($opportunities as $opportunity)
                <tr>
                    <td>{{ $opportunity['contact_name'] }}</td>
                    <td>{{ $opportunity['email'] }}</td>
                    <td>{{ $opportunity['phone_no'] }}</td>
                    <td>{{ $opportunity['opportunity_name'] }}</td>
                    <td>{{ $opportunity['stage'] }}</td>
                    <td>{{ $opportunity['status'] }}</td>
                    <td>{{ $opportunity['owner'] }}</td>
                    <td>{{ $opportunity['follower'] }}</td>
                    <td>{{ $opportunity['tags'] }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>
</body>
</html>

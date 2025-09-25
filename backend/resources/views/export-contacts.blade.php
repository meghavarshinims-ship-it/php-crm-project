<!DOCTYPE html>
<html>
<head>
    <title>Contacts PDF</title>
    <style>
        table {
            width: 100%;
            border-collapse: collapse;
            font-family: sans-serif;
        }
        th, td {
            border: 1px solid #000;
            padding: 6px;
            text-align: left;
        }
        th {
            background: #f0f0f0;
        }
    </style>
</head>
<body>
    <h2>Contacts</h2>
    <table>
        <thead>
            <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone No</th>
                <th>Tags</th>
                <th>Agent</th>
                <th>Date</th>
                <th>Priority</th>
            </tr>
        </thead>
        <tbody>
            @foreach($contacts as $contact)
                <tr>
                    <td>{{ $contact['name'] }}</td>
                    <td>{{ $contact['email'] }}</td>
                    <td>{{ $contact['phone_no'] }}</td>
                    <td>{{ $contact['tags'] }}</td>
                    <td>{{ $contact['agent'] }}</td>
                    <td>{{ $contact['assigned_agent_date'] }}</td>
                    <td>{{ $contact['Priority'] }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>
</body>
</html>

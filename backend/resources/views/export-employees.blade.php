<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Employees PDF</title>
    <style>
        body {
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 12px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
        }
        th, td {
            border: 1px solid #000;
            padding: 6px;
            text-align: left;
            word-break: break-word;
        }
        th {
            background: #f0f0f0;
        }
    </style>
</head>
<body>
    <h2>Employees</h2>
    <table>
        <thead>
            <tr>
                <!-- <th>Employee ID</th> -->
                <th>Name</th>
                <th>Email</th>
                <th>Job Title</th>
                <th>City</th>
                <th>Status</th>
            </tr>
        </thead>
        <tbody>
            @foreach($employees as $employee)
                <tr>
                    <!-- <td>{{ $employee['employee_id'] }}</td> -->
                    <td>{{ $employee['name'] }}</td>
                    <td>{{ $employee['email'] }}</td>
                    <td>{{ $employee['job_title'] }}</td>
                    <td>{{ $employee['city'] }}</td>
                    <td>{{ $employee['status'] }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>
</body>
</html>

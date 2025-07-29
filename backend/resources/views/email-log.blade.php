<!DOCTYPE html>
<html>
<head>
    <title>{{ $subjectLine ?? '' }}</title>
</head>
<body>
    <div>{!! nl2br(e($body ?? '')) !!}</div>
</body>
</html>
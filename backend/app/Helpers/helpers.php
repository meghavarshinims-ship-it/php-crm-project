<?php

use App\Models\Tenant\EmailLog;
use App\Models\Tenant\MessageLog;

function apiResponse($code, $message, $data = [])
{
    // If data is a resource collection with paginator
    if ($data instanceof \Illuminate\Http\Resources\Json\ResourceCollection && $data->resource instanceof \Illuminate\Contracts\Pagination\LengthAwarePaginator) {
        return response()->json([
            'code' => $code,
            'message' => $message,
            'data' => $data->collection,
            'meta' => $data->resource->toArray()['meta'] ?? [
                'current_page' => $data->currentPage(),
                'last_page' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
            ],
            'links' => $data->resource->toArray()['links'] ?? [],
        ], $code);
    }

    // If data is a paginator
    if ($data instanceof \Illuminate\Contracts\Pagination\LengthAwarePaginator) {
        return response()->json([
            'code' => $code,
            'message' => $message,
            'data' => $data->items(),
            'meta' => [
                'current_page' => $data->currentPage(),
                'last_page' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
            ],
            'links' => [
                'first' => $data->url(1),
                'last' => $data->url($data->lastPage()),
                'prev' => $data->previousPageUrl(),
                'next' => $data->nextPageUrl(),
            ],
        ], $code);
    }

    return response()->json([
        'code' => $code,
        'message' => $message,
        'data' => $data,
    ], $code);
}

function getAuditTitle($audit)
{
    $classBaseName = class_basename($audit->auditable_type);

    if ($audit->event === 'created') {

        if (class_basename(MessageLog::class) == $classBaseName) {
            return "Message Sent";
        } elseif (class_basename(EmailLog::class) == $classBaseName) {
            return "Email Sent";
        } else {
            return 'New ' . $classBaseName . ' Added';
        }

    } elseif ($audit->event === 'updated') {
        // You can inspect modified fields here
        $modified = implode(', ', array_keys($audit->getModified()));
        return ucfirst($modified) . ' changed';
    } elseif ($audit->event === 'deleted') {
        return $classBaseName . ' Deleted';
    }

    return ucfirst($audit->event);
}

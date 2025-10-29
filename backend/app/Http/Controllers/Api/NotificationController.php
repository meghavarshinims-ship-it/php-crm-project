<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\NotificationRequest;
use App\Http\Resources\NotificationResource;
use App\Models\Tenant\Notification;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        $limit = $request->get('limit', 15);
        $user = $request->user();

        try {
            // Only fetch active notifications that belong to the logged in user
            $query = Notification::query()
                ->where('is_active', true)
                ->where(function ($q) use ($user) {
                    $q->where('assigned_to_user_id', $user->id)
                    ->orWhere('created_by_user_id', $user->id);
                })
                ->applyFilters($request->all());

            $notifications = $query
                ->orderBy('created_at', 'desc')
                ->paginateData($limit);

            return apiResponse(200, 'Notifications fetched successfully', NotificationResource::collection($notifications));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed fetching notifications', [
                'error' => $e->getMessage(),
                'user_id' => $user->id ?? null,
            ]);

            return apiResponse(500, 'Failed to fetch notifications');
        }
    }

    public function store(NotificationRequest $request)
    {
        $notification = Notification::create($request->validated());
        return apiResponse(200, 'Notification created successfully', new NotificationResource($notification));
    }

    public function show(Notification $notification)
    {
        return apiResponse(200, 'Notification fetched successfully', new NotificationResource($notification));
    }

    public function update(NotificationRequest $request, Notification $notification)
    {
        $notification->update($request->validated());
        return apiResponse(200, 'Notification updated successfully', new NotificationResource($notification));
    }

    public function markAsRead(Notification $notification)
    {
        $notification->update(['is_read' => true]);
        return apiResponse(200, 'Notification marked as read');
    }

    public function markAsUpdated(Notification $notification)
    {
        $notification->update(['is_updated' => true]);
        return apiResponse(200, 'Notification marked as updated');
    }

    public function markAsDeleted(Notification $notification)
    {
        $notification->update(['is_deleted' => true]);
        return apiResponse(200, 'Notification marked as deleted');
    }

    public function markEmailSent(Notification $notification)
    {
        $notification->update(['is_email_sent' => true]);
        return apiResponse(200, 'Email notification marked as sent');
    }

    public function destroy(Notification $notification)
    {
        $notification->delete();
        return apiResponse(200, 'Notification deleted');
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\NotificationRequest;
use App\Http\Resources\NotificationResource;
use App\Models\Tenant\Notification;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;

class NotificationController extends Controller
{
 public function index(Request $request)
{
    $limit = $request->get('limit', 15);
    $user = $request->user();

    // ✅ language params
    $lang = $request->get('lang', 'en');
    $translate = $request->get('translation', false);

    try {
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

        $filteredCollection = $notifications->getCollection()->filter(function ($item) {
            if (empty($item->related_model) || empty($item->related_model_id)) {
                return false;
            }

            $modelClass = 'App\\Models\\Tenant\\' . $item->related_model;
            if (!class_exists($modelClass)) {
                return false;
            }

            return $modelClass::where('id', $item->related_model_id)->exists();
        })->values();

        $currentPage = $notifications->currentPage();
        $perPage = $notifications->perPage();
        $totalFiltered = $filteredCollection->count();

        $paginated = new LengthAwarePaginator(
            $filteredCollection->forPage($currentPage, $perPage)->values(),
            $totalFiltered,
            $perPage,
            $currentPage,
            [
                'path' => request()->url(),
                'query' => request()->query(),
            ]
        );

        $totalUnread = $filteredCollection->filter(function ($item) use ($user) {
            return !$item->is_read && (
                $item->assigned_to_user_id == $user->id ||
                $item->created_by_user_id == $user->id
            );
        })->count();

        return apiResponse(
            200,
            'Notifications fetched successfully',
            \App\Http\Resources\NotificationResource::collection($paginated)
                ->additional([
                    'lang' => $lang,
                    'translation' => $translate
                ]),
            ['total_unread' => $totalUnread]
        );

    } catch (\Exception $e) {
        \Log::error('Failed fetching notifications', [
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
    public function markAllAsRead(Request $request)
    {
        $user = $request->user();

        try {
            Notification::where('is_active', true)
                ->where(function ($q) use ($user) {
                    $q->where('assigned_to_user_id', $user->id)
                      ->orWhere('created_by_user_id', $user->id);
                })
                ->update(['is_read' => true]);

            return apiResponse(200, 'All notifications marked as read');
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Failed to mark all notifications read', [
                'error' => $e->getMessage(),
                'user_id' => $user->id ?? null,
            ]);

            return apiResponse(500, 'Failed to mark notifications as read');
        }
    }
}

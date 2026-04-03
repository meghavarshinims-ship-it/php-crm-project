<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\NotificationRequest;
use App\Http\Resources\NotificationResource;
use App\Models\Tenant\Notification;
use Illuminate\Http\Request;
use App\Helpers\DynamicTranslator;
use Illuminate\Support\Facades\Schema;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Log;

class NotificationController extends Controller
{
    // public function index(Request $request)
    // {
    //     $limit = $request->get('limit', 15);
    //     $user = $request->user();

    //     // ✅ language params
    //     $lang = $request->get('lang', 'en');
    //     $translate = $request->get('translation', false);

    //     try {
    //         $query = Notification::query()
    //             ->where('is_active', true)
    //             ->where(function ($q) use ($user) {
    //                 $q->where('assigned_to_user_id', $user->id)
    //                 ->orWhere('created_by_user_id', $user->id);
    //             })
    //             ->applyFilters($request->all());

    //         $notifications = $query
    //             ->orderBy('created_at', 'desc')
    //             ->paginateData($limit);

    //         $filteredCollection = $notifications->getCollection()->filter(function ($item) {
    //             if (empty($item->related_model) || empty($item->related_model_id)) {
    //                 return false;
    //             }

    //             $modelClass = 'App\\Models\\Tenant\\' . $item->related_model;
    //             if (!class_exists($modelClass)) {
    //                 return false;
    //             }

    //             return $modelClass::where('id', $item->related_model_id)->exists();
    //         })->values();

    //         $currentPage = $notifications->currentPage();
    //         $perPage = $notifications->perPage();
    //         $totalFiltered = $filteredCollection->count();

    //         $paginated = new LengthAwarePaginator(
    //             $filteredCollection->forPage($currentPage, $perPage)->values(),
    //             $totalFiltered,
    //             $perPage,
    //             $currentPage,
    //             [
    //                 'path' => request()->url(),
    //                 'query' => request()->query(),
    //             ]
    //         );

    //         $totalUnread = $filteredCollection->filter(function ($item) use ($user) {
    //             return !$item->is_read && (
    //                 $item->assigned_to_user_id == $user->id ||
    //                 $item->created_by_user_id == $user->id
    //             );
    //         })->count();

    //         return apiResponse(
    //             200,
    //             'Notifications fetched successfully',
    //             \App\Http\Resources\NotificationResource::collection($paginated)
    //                 ->additional([
    //                     'lang' => $lang,
    //                     'translation' => $translate
    //                 ]),
    //             ['total_unread' => $totalUnread]
    //         );

    //     } catch (\Exception $e) {
    //         \Log::error('Failed fetching notifications', [
    //             'error' => $e->getMessage(),
    //             'user_id' => $user->id ?? null,
    //         ]);

    //             return apiResponse(500, 'Failed to fetch notifications');
    //         }
    // }

    public function index(Request $request)
    {
        $limit = (int) $request->get('limit', 10);
        $user  = $request->user();

        $lang      = $request->get('lang', 'en');
        $translate = $request->boolean('translation', false);

        try {

            /**
             * STEP 1: FETCH (NO PAGINATION)
             */
            $notifications = Notification::query()
                ->where('is_active', true)
                ->where(function ($q) use ($user) {
                    $q->where('assigned_to_user_id', $user->id)
                        ->orWhere('created_by_user_id', $user->id);
                })
                ->applyFilters($request->all())
                ->orderByDesc('created_at')
                ->get();

            /**
             * STEP 2: FILTER INVALID RELATED MODELS
             */
            $filtered = $notifications->filter(function ($item) {
                if (!$item->related_model || !$item->related_model_id) {
                    return false;
                }

                $modelClass = 'App\\Models\\Tenant\\' . $item->related_model;

                return class_exists($modelClass)
                    && $modelClass::on('tenant')->whereKey($item->related_model_id)->exists();
            })->values();

            /**
             * STEP 3: UNREAD COUNT
             */
            $totalUnread = $filtered->filter(function ($item) use ($user) {
                return !$item->is_read && (
                    $item->assigned_to_user_id == $user->id ||
                    $item->created_by_user_id == $user->id
                );
            })->count();

            /**
             * 🚀 NEW: Preload employees (FIX N+1 + ensure names work)
             */
            $employeeIds = $filtered
                ->pluck('created_by_user_id')
                ->merge($filtered->pluck('assigned_to_user_id'))
                ->filter()
                ->unique();

            $employees = \App\Models\Tenant\Employee::on('tenant')
                ->select('id', 'first_name', 'last_name')
                ->whereIn('id', $employeeIds)
                ->get()
                ->keyBy('id');

            /**
             * STEP 4: TRANSFORM (LIGHTWEIGHT)
             */
            $transformed = $filtered->map(function ($item) use ($translate, $lang, $user, $employees) {

                /**
                 * ✅ NEW: Build smart description using employee names
                 */
                $taskTitle = trim(preg_replace('/^.*?[\'"](.+?)[\'"].*$/', '$1', $item->description));
                $creator  = $employees[$item->created_by_user_id] ?? null;
                $assigned = $employees[$item->assigned_to_user_id] ?? null;

                $creatorName  = $creator
                    ? trim($creator->first_name . ' ' . $creator->last_name)
                    : 'Someone';

                $assignedName = $assigned
                    ? trim($assigned->first_name . ' ' . $assigned->last_name)
                    : 'User';

                if ($item->related_model === 'Task') {
                    if ($item->created_by_user_id == $user->id) {
                        // ✅ creator view
                        $description = 'Task has been created for ' . $assignedName . '.';
                    } elseif ($item->assigned_to_user_id == $user->id) {
                        // ✅ assigned user view
                        $description = $creatorName . ' assigned a task to you: "' . $taskTitle . '"';
                    } else {
                        $description = $taskTitle;
                    }
                } elseif ($item->related_model === 'Note') {
                    if ($item->created_by_user_id == $user->id) {
                        // ✅ creator view
                        $description = 'Note has been created for ' . $assignedName . '.';
                    } elseif ($item->assigned_to_user_id == $user->id) {
                        // ✅ assigned user view
                        $description = $creatorName . ' added a note for you.';
                    } else {
                        $description = $item->description;
                    }
                } elseif ($item->related_model === 'Contact') {
                    if ($item->title === 'Contact Document Uploaded') {
                        if ($item->created_by_user_id == $user->id) {
                            // ✅ creator view
                            $description = 'Document uploaded for ' . $assignedName . '.';
                        } elseif ($item->assigned_to_user_id == $user->id) {
                            // ✅ assigned user view
                            $description = $creatorName . ' uploaded a document for you.';
                        } else {
                            $description = $item->description;
                        }
                    } else {
                        $description = $item->description;
                    }
                } else {
                    $description = $item->description;
                }

                if ($translate && $description) {
                    $description = DynamicTranslator::auto_translate($description, $lang);
                }

                $relatedData = null;

                if (!$item->related_model || !$item->related_model_id) {
                    return [
                        'id'           => $item->id,
                        'description'  => $description,
                        'created_at'   => refactorDateTimezoneHuman($item->created_at),
                        'related_data' => null,
                        'related_model'    => $item->related_model,
                        'related_model_id' => $item->related_model_id,
                    ];
                }

                $modelClass = 'App\\Models\\Tenant\\' . $item->related_model;

                if (!class_exists($modelClass)) {
                    return [
                        'id'           => $item->id,
                        'description'  => $description,
                        'created_at'   => refactorDateTimezoneHuman($item->created_at),
                        'related_data' => null,
                        'related_model'    => $item->related_model,
                        'related_model_id' => $item->related_model_id,
                    ];
                }

                $model = new $modelClass;
                $table = $model->getTable();

                $schema = Schema::connection('tenant');

                // Special handling for Task, MessageLog, EmailLog, Note: get related_data from the linked contact or assigned employee
                if (in_array($item->related_model, ['Task', 'MessageLog', 'EmailLog', 'Note'])) {
                    try {
                        $relatedRecord = $modelClass::on('tenant')->find($item->related_model_id);
                        if ($relatedRecord) {
                            $contact = null;

                            // Try contact_id first (Task, EmailLog)
                            if (!empty($relatedRecord->contact_id)) {
                                $contact = \App\Models\Tenant\Contact::on('tenant')->find($relatedRecord->contact_id);
                            }
                            // Try loggable_id (MessageLog)
                            elseif (!empty($relatedRecord->loggable_id)) {
                                $relatedType = $relatedRecord->loggable_type ?? '';
                                if (str_contains($relatedType, 'Contact')) {
                                    $contact = \App\Models\Tenant\Contact::on('tenant')->find($relatedRecord->loggable_id);
                                }
                            }

                            if ($contact) {
                                $relatedData = [
                                    'first_name' => $contact->first_name,
                                    'last_name'  => $contact->last_name,
                                    'profile'    => $contact->profile ?? null,
                                    'contact_id' => $contact->id,
                                ];
                            }
                        }
                    } catch (\Throwable $notifE) {
                        \Log::warning('Failed to fetch related data for notification', [
                            'notification_id' => $item->id,
                            'model'           => $item->related_model,
                            'model_id'        => $item->related_model_id,
                            'error'           => $notifE->getMessage(),
                        ]);
                    }

                    return [
                        'id'               => $item->id,
                        'description'      => $description,
                        'created_at'       => refactorDateTimezoneHuman($item->created_at),
                        'related_model'    => $item->related_model,
                        'related_model_id' => $item->related_model_id,
                        'related_data'     => $relatedData,
                    ];
                }

                if (!$schema->hasColumn($table, 'first_name') || !$schema->hasColumn($table, 'last_name')) {
                    return [
                        'id'           => $item->id,
                        'description'  => $description,
                        'created_at'   => refactorDateTimezoneHuman($item->created_at),
                        'related_model'    => $item->related_model,
                        'related_model_id' => $item->related_model_id,
                        'related_data'     => null,
                    ];
                }

                $select = ['id', 'first_name', 'last_name'];

                if ($schema->hasColumn($table, 'profile_picture')) {
                    $select[] = 'profile_picture';
                }

                if ($schema->hasColumn($table, 'contact_id')) {
                    $select[] = 'contact_id';
                }

                try {
                    $record = $modelClass::on('tenant')->select($select)->find($item->related_model_id);

                    if ($record) {
                        $profile = null;

                        if (!empty($record->profile_picture)) {
                            $profile = $record->profile_picture;
                        } elseif (!empty($record->contact_id)) {
                            $contact = \App\Models\Tenant\Contact::on('tenant')->find($record->contact_id);
                            $profile = $contact?->profile;
                        }

                        $relatedData = [
                            'first_name' => $record->first_name,
                            'last_name'  => $record->last_name,
                            'profile'    => $profile,
                            'contact_id' => $item->related_model === 'Contact' ? $record->id : ($record->contact_id ?? null),
                        ];
                    }
                } catch (\Throwable $e) {
                    \Log::warning('Failed to fetch related_data for notification', [
                        'notification_id' => $item->id,
                        'related_model'   => $item->related_model,
                        'related_model_id' => $item->related_model_id,
                        'error'           => $e->getMessage(),
                    ]);
                }

                return [
                    'id'           => $item->id,
                    'description'  => $description,
                    'created_at'   => refactorDateTimezoneHuman($item->created_at),
                    'related_model'    => $item->related_model,
                    'related_model_id' => $item->related_model_id,
                    'related_data' => $relatedData,
                ];
            });

            /**
             * STEP 5: MANUAL PAGINATION (CORRECT)
             */
            $page   = LengthAwarePaginator::resolveCurrentPage();
            $total  = $transformed->count();
            $items  = $transformed->slice(($page - 1) * $limit, $limit)->values();

            $paginated = new \Illuminate\Pagination\LengthAwarePaginator(
                $items,
                $total,
                $limit,
                $page,
                [
                    'path'  => request()->url(),
                    'query' => request()->query(),
                ]
            );

            return apiResponse(
                200,
                'Notifications fetched successfully',
                $paginated,
                ['total_unread' => $totalUnread]
            );
        } catch (\Throwable $e) {
            \Log::error('Failed fetching lite notifications', [
                'error'   => $e->getMessage(),
                'user_id' => $user->id ?? null,
            ]);

            return apiResponse(500, 'Failed to fetch notifications');
        }
    }


    public function notificationCount(Request $request)
    {
        try {
            $user = $request->user();

            $count = Notification::query()
                ->where('is_active', true)
                ->where('is_read', false)
                ->where(function ($q) use ($user) {
                    $q->where('assigned_to_user_id', $user->id)
                        ->orWhere('created_by_user_id', $user->id);
                })
                ->whereNotNull('related_model')
                ->whereNotNull('related_model_id')
                ->get([
                    'related_model',
                    'related_model_id'
                ])
                ->filter(function ($item) {
                    $modelClass = 'App\\Models\\Tenant\\' . $item->related_model;

                    return class_exists($modelClass)
                        && $modelClass::whereKey($item->related_model_id)->exists();
                })
                ->count();

            return apiResponse(
                200,
                'Notification count fetched successfully',
                [
                    'count' => $count
                ]
            );
        } catch (\Throwable $e) {
            \Log::error('Failed fetching notification count', [
                'error' => $e->getMessage(),
                'user_id' => $user->id ?? null,
            ]);

            return apiResponse(
                500,
                'Failed to fetch notification count'
            );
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

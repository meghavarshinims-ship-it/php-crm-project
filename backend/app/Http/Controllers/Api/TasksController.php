<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\TaskRequest;
use App\Http\Resources\TaskResource;
use App\Models\Tenant\Task;
use App\Models\Tenant\CalendarAppointment;
use Illuminate\Http\Request;
use App\Services\EmailSequenceService;


class TasksController extends Controller
{
    protected EmailSequenceService $emailSequenceService;

    public function __construct(EmailSequenceService $emailSequenceService)
    {
        $this->emailSequenceService = $emailSequenceService;
    }
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $lang = $request->get('lang', 'en');
        $traslate = true;
        if($lang == 'en'){
            $traslate = false;
        }
        $request->merge([
                'translation' => $traslate,
                'lang' => $lang,
            ]);
        $user = auth()->user();
        $roleSlug = $user?->role?->slug;

        $query = Task::query()
            ->select([
                'id',
                'title',
                'description',
                'status',
                'priority',
                'start_date',
                'due_date',
                'start_time',
                'end_time',
                'appointment_start_time',
                'appointment_end_time',
                'appointment_id',
                'contact_id',
                'opportunity_id',
                'agent_id',
                'created_by',
                'created_at',
            ])
            ->applyFilters($request->all());

        // 🔐 Role-based access
        if (!in_array($roleSlug, ['super_admin', 'administrator'])) {
            $query->where('created_by', $user->id);
            $query->orWhere('assigned_to', $user->id);
        }

       
        if ($request->filled('contact_id')) {
            $query->where('contact_id', $request->contact_id);
        } elseif ($request->filled('opportunity_id')) {
            $query->where('opportunity_id', $request->opportunity_id);
        } elseif (!$request->has('all_tasks')) {
            // No valid scope → empty response
            return apiResponse(200, 'Tasks retrieved successfully', []);
        }

        // ✅ Eager load ONLY required relations & fields
        $tasks = $query
            ->with([
                'contact:id,first_name,last_name',
                'agent:id,username,first_name,last_name',
            ])
            ->latest('created_at')
            ->paginate($limit);

        $tasks->getCollection()->transform(function ($task) {
            return [
                'status'      => $task->status,
                'id'          => $task->id,
                'title'       => $task->title,
                'description' => $task->description,
                'start_date'  => $task->start_date,
                'start_time' => $task->start_time,
                'end_time' => $task->end_time,

                'contact'     => $task->contact ? [
                    'id'         => $task->contact->id,
                    'first_name' => $task->contact->first_name,
                    'profile'    => $task->contact->profile ?? null,
                ] : null,
                "created_at" => $task->created_at,
                'agent'       => $task->agent ? [
                    'id'         => $task->agent->id,
                    'first_name' => $task->agent->first_name,
                    'profile'    => $task->agent->profile ?? null,
                ] : null,

                'attachments' => $task->attachments ?? [],
                'priority'    => $task->priority,
            ];
        });

        return apiResponse(
            200,
            'Tasks retrieved successfully',
            $tasks
        );
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(TaskRequest $request)
    {
        try {
            $task = Task::createFromRequest($request);
           
            $timezone = $request->timezone ?: getUserOrCompanyTimezone();
            $taskResource = new TaskResource($task);
            try {
                $this->emailSequenceService->triggerWelcomeEmails('Task Created', 'Task', $taskResource->id);
            } catch (\Exception $e) {
                // Log the exception or handle it as needed

            }
            if ($request->assigned_to) {
                $appointmentResult = createCalendarAppointmentFromTask($task,$timezone);
                if (!$appointmentResult['success']) {
                    return apiResponse(
                        409,
                        "Task created but appointment failed: " . $appointmentResult['message'],
                        $taskResource
                    );
                }
                $appointmentData = $appointmentResult['data'] ?? null;
                if ($appointmentData) {
                    // adjust according to returned structure; assume appointment id available:
                    $appointmentId = $appointmentData['id'] ?? $appointmentData->id ?? null;
                    if ($appointmentId) {
                        $task->appointment_id = $appointmentId;
                        
                        $task->save();
                        // refresh resource to include updated fields
                        // $taskResource = new TaskResource($task);
                    }
                }

                // Create Notification for the task
                try {
                    \App\Models\Tenant\Notification::create([
                        'title'               => 'New Task Created: ' . $task->title,
                        'description'         => "A task was created for this '{$task->title}'.",
                        'related_model'       => 'Task',
                        'related_model_id'    => $task->id,
                        'type'                => 'in_app',
                        'created_by_user_id'  => $task->created_by ?? null,
                        'assigned_to_user_id' => $request->assigned_to,
                        'is_read'             => false,
                        'is_email_sent'       => false,
                        'is_active'           => true,
                    ]);
                } catch (\Exception $e) {
                    // Log but don't fail the request
                }

                return apiResponse(
                    200,
                    "Task and appointment created successfully",
                    []
                );
            }
            return apiResponse(200, "Task created successfully", ['task' => $taskResource]);
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to create task: " . $e->getMessage());
        }
    }


    /**
     * Display the specified resource.
     */
    public function show(Task $task)
    {
        $task = new TaskResource($task);
        return apiResponse(200, "Task retrived successfully", $task);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(TaskRequest $request, Task $task)
    {

        $task->updateFromRequest($request);
        $timezone = $request->timezone ?: getUserOrCompanyTimezone();
        
        $appointmentResult = updateCalendarAppointmentFromTask($task,$timezone);

        // Prepare resource only for response
        $taskResource = new TaskResource($task);

        if (!$appointmentResult['success']) {
            return apiResponse(
                409,
                "Task updated but appointment update failed: " . $appointmentResult['message'],
                $taskResource
            );
        }

        $appointmentData = $appointmentResult['data'] ?? null;
                if ($appointmentData) {
                    // adjust according to returned structure; assume appointment id available:
                    $appointmentId = $appointmentData['id'] ?? $appointmentData->id ?? null;
                    if ($appointmentId) {
                        $task->appointment_id = $appointmentId;
                        
                        $task->save();
                        // refresh resource to include updated fields
                        $taskResource = new TaskResource($task->fresh());
                    }
                }

        return apiResponse(200, "Task and appointment updated successfully", [
           
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Task $task)
    {
        try {
            // Delete related calendar appointment (if exists)
            $appointment = CalendarAppointment::where('task_id', $task->id)->first();

            if ($appointment) {
                $appointment->delete();
            }

            // Delete the task
            $task->delete();

            return apiResponse(200, "Task and related appointment deleted successfully");
        } catch (\Exception $e) {
            return apiResponse(500, "Failed to delete task: " . $e->getMessage());
        }
    }
    public function deleteByContact(Request $request)
    {
        try {

            $request->validate([
                'contact_id'  => 'required|integer',
                'assigned_to' => 'required'
            ]);

           

            $user = auth()->user();
            $roleSlug = $user?->role?->slug;

            /*
            |--------------------------------------------------------------------------
            | Normalize assigned_to (array or single)
            |--------------------------------------------------------------------------
            */

            $assignedTo = is_array($request->assigned_to)
                ? $request->assigned_to
                : [$request->assigned_to];

            /*
            |--------------------------------------------------------------------------
            | Base Query
            |--------------------------------------------------------------------------
            */

            $query = Task::where('contact_id', $request->contact_id)
                ->whereIn('assigned_to', $assignedTo);

            /*
            |--------------------------------------------------------------------------
            | Role Security
            |--------------------------------------------------------------------------
            */

            if (!in_array($roleSlug, ['super_admin', 'administrator'])) {
                $query->where(function ($q) use ($user) {
                    $q->where('created_by', $user->id)
                        ->orWhere('assigned_to', $user->id)
                        ->orWhere('agent_id', $user->id);
                });
            }

            $tasks = $query->get();

            if ($tasks->isEmpty()) {
                return apiResponse(404, 'No tasks found');
            }

            /*
            |--------------------------------------------------------------------------
            | Delete appointments + tasks
            |--------------------------------------------------------------------------
            */

            foreach ($tasks as $task) {
                CalendarAppointment::where('task_id', $task->id)->delete();
                $task->delete(); // soft delete
            }

            return apiResponse(
                200,
                'Tasks deleted successfully',
                ['deleted_count' => $tasks->count()]
            );

        } catch (\Exception $e) {

            return apiResponse(
                500,
                'Failed to delete tasks: ' . $e->getMessage()
            );
        }
    }
}

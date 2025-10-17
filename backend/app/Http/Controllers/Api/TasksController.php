<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\TaskRequest;
use App\Http\Resources\TaskResource;
use App\Models\Tenant\Task;
use Illuminate\Http\Request;

class TasksController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $user = auth()->user();
        $roleSlug = $user?->role?->slug;

        $query = Task::applyFilters($request->all());
        if (!in_array($roleSlug, ['super_admin', 'administrator'])) {
            $query->where(function ($q) use ($user) {
                $q->where('created_by', $user->id);
            });
        }


        if ($request->filled('contact_id')) {
            $query->where('contact_id', $request->contact_id);
        } elseif ($request->filled('opportunity_id')) {
            $query->where('opportunity_id', $request->opportunity_id);
        } elseif ($request->has('all_tasks')) {
            $query = $query;
        } else {
            $tasks = $query->paginateData($limit);

            $tasks = TaskResource::collection($tasks);
            // return empty paginated data
            return apiResponse(200, "Tasks retrieved successfully", $tasks);
        }

        $tasks = $query->paginateData($limit);

        $tasks = TaskResource::collection($tasks);

        return apiResponse(200, "Tasks retrived successfully", $tasks);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(TaskRequest $request)
    {
        $task = Task::createFromRequest($request);

        $task = new TaskResource($task);

        return apiResponse(200, "Task saved successfully", $task);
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

        $task = new TaskResource($task);

        return apiResponse(200, "Task updated successfully", $task);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Task $task)
    {
        $task->delete();

        return apiResponse(200, "Task deleted successfully");
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ContactRequest;
use App\Services\ContactService;
use Illuminate\Http\Request;
use App\Helpers\ApiResponse;
use App\Constants\ApiResponseMessage;
use App\Http\Requests\Contact\ContactTaskRequest;

class ContactController extends Controller
{
    protected ContactService $contactService;

    public function __construct(ContactService $contactService)
    {
        $this->contactService = $contactService;
    }

    public function index(Request $request)
    {
        return ApiResponse::send(function () use ($request) {

            return $this->contactService->listContacts($request);
        });
    }

    public function store(ContactRequest $request)
    {
        return ApiResponse::send(function () use ($request) {

            $contact = $this->contactService->createContact($request);

            return $contact;
        }, ApiResponseMessage::CONTACT_CREATED, 201);
    }

    public function update(ContactRequest $request, $id)
    {
        return ApiResponse::send(function () use ($request, $id) {

            $contact = $this->contactService->updateContact($request, $id);

            return $contact;
        }, ApiResponseMessage::CONTACT_UPDATED);
    }

    public function destroy($id)
    {
        return ApiResponse::send(function () use ($id) {

            $this->contactService->deleteContact($id);

            return null;
        }, ApiResponseMessage::CONTACT_DELETED);
    }
    public function show($id)
    {
        return ApiResponse::send(function () use ($id) {

            return $this->contactService->getContactDetail($id);
        });
    }
    public function addAttachment(Request $request, $contactId)
    {
        return ApiResponse::send(function () use ($request, $contactId) {
            $request->validate([
                'attachments.*' => 'required|file|max:10240', // 10MB per file
            ]);

            $attachments = [];
            if ($request->hasFile('attachments')) {
                foreach ($request->file('attachments') as $file) {
                    $attachments[] = $this->contactService->addAttachment($contactId, $file);
                }
            }

            return [
                'message' => ApiResponseMessage::ATTACHMENT_UPLOADED,
                'attachments' => $attachments,
            ];
        }, ApiResponseMessage::ATTACHMENT_UPLOADED, 201);
    }

    public function deleteAttachment($attachmentId)
    {
        return \App\Helpers\ApiResponse::send(function () use ($attachmentId) {
            $this->contactService->deleteAttachment($attachmentId);

            return null;
        }, ApiResponseMessage::ATTACHMENT_DELETED);
    }
    // Create a new task
    public function createTask(ContactTaskRequest $request, $contactId)
    {
        return ApiResponse::send(function () use ($request, $contactId) {
            $task = $this->contactService->createTask($contactId, $request->validated());

            // Get updated grouped task list for the contact
            $tasks = \App\Models\Tenant\ContactTask::where('contact_id', $contactId)->get();
            $now = now();

            $grouped = [
                'overdue' => [],
                'upcoming' => [],
                'completed' => [],
            ];

            foreach ($tasks as $t) {
                if ($t->status === 'completed') {
                    $grouped['completed'][] = $t;
                } elseif ($t->due_date < $now) {
                    $grouped['overdue'][] = $t;
                } else {
                    $grouped['upcoming'][] = $t;
                }
            }

            return [
                'message' => ApiResponseMessage::TASK_CREATED,
                'task' => $task,
                'task_list' => $grouped
            ];
        });
    }

    // Edit/update a task
    public function updateTask(ContactTaskRequest $request, $taskId)
    {
        return ApiResponse::send(function () use ($request, $taskId) {
            $task = $this->contactService->updateTask($taskId, $request->validated());
            return [
                'message' => ApiResponseMessage::TASK_UPDATED,
                'task' => $task
            ];
        });
    }

    // Mark a task as completed
    public function markTaskCompleted($taskId)
    {
        return ApiResponse::send(function () use ($taskId) {
            $task = $this->contactService->markTaskCompleted($taskId);
            return [
                'message' => ApiResponseMessage::TASK_MARKED_COMPLETED,
                'task' => $task
            ];
        });
    }

    // Delete a task
    public function deleteTask($taskId)
    {
        return ApiResponse::send(function () use ($taskId) {
            $this->contactService->deleteTask($taskId);
            return [
                'message' => ApiResponseMessage::TASK_DELETED
            ];
        });
    }
}

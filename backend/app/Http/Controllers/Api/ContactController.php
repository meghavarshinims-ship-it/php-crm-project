<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ContactRequest;
use App\Services\ContactService;
use Illuminate\Http\Request;
use App\Helpers\ApiResponse;
use App\Constants\ApiResponseMessage;
use App\Http\Requests\ContactTaskRequest;
use App\Helpers\DynamicTranslator;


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

        $lang = $request->get('lang', 'en');

        $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);

        return ApiResponse::send(function () use ($request) {

            $contact = $this->contactService->createContact($request);

            return $contact;
        }, DynamicTranslator::auto_translate(ApiResponseMessage::CONTACT_CREATED, $lang), 201);
    }

    public function update(ContactRequest $request, $id)
    {
        $lang = $request->get('lang', 'en');

        $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);
        return ApiResponse::send(function () use ($request, $id) {

            $contact = $this->contactService->updateContact($request, $id);

            return $contact;
        }, DynamicTranslator::auto_translate(ApiResponseMessage::CONTACT_UPDATED, $lang));
    }

    public function destroy(Request $request, $id)
    {
        $lang = $request->get('lang', 'en');

        $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);
        return ApiResponse::send(function () use ($id) {

            $this->contactService->deleteContact($id);

            return null;
        }, DynamicTranslator::auto_translate(ApiResponseMessage::CONTACT_DELETED, $lang));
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

            return [
                'message' => ApiResponseMessage::TASK_CREATED,
                'task' => $task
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
    public function sendSms(Request $request, $contactId)
    {
        return ApiResponse::send(function () use ($request, $contactId) {
            $request->validate([
                'message' => 'required|string',
                'mobile' => 'nullable|string'
            ]);

            $this->contactService->sendSmsToContact($contactId, $request->message, $request->mobile ?? null);

        },ApiResponseMessage::SMS_SENT);
    }
}

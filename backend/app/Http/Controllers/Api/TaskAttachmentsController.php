<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AddAttachmentsRequest;
use App\Http\Requests\RemoveTaskAttachmentRequest;
use App\Http\Resources\TaskResource;
use App\Models\Tenant\Media;
use App\Models\Tenant\Task;
use Illuminate\Http\Request;

class TaskAttachmentsController extends Controller
{
    public function addAttachments(AddAttachmentsRequest $request, Task $task)
    {
        if ($request->hasFile('attachments') && is_array($request->attachments)) {
            foreach ($request->attachments as $key => $attachment) {
                $task->addMedia($attachment)
                    ->toMediaCollection('attachments');
            }
        }

        $task = new TaskResource($task);

        return apiResponse(200, "Attachments updated successfully", $task);
    }

    public function removeAttachments(RemoveTaskAttachmentRequest $request, Task $task)
    {
        Media::where('model_type', get_class($task))
                ->where('model_id', $task->id)
                ->where('id', $request->media_id)
                ->first()
                ->delete();

        $task = new TaskResource($task);

        return apiResponse(200, "Attachment removed successfully", $task);
    }
}

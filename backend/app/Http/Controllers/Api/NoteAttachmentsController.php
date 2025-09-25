<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AddAttachmentsRequest;
use App\Http\Requests\RemoveNoteAttachmentRequest;
use App\Http\Resources\NoteResource;
use App\Models\Tenant\Note;
use App\Models\Tenant\Media;
use Illuminate\Http\Request;

class NoteAttachmentsController extends Controller
{
    public function addAttachments(AddAttachmentsRequest $request, Note $note)
    {
        if ($request->hasFile('attachments') && is_array($request->attachments)) {
            foreach ($request->attachments as $key => $attachment) {
                $note->addMedia($attachment)
                    ->toMediaCollection('attachments');
            }
        }

        $note = new NoteResource($note);

        return apiResponse(200, "Attachments updated successfully", $note);
    }

    public function removeAttachments(RemoveNoteAttachmentRequest $request, Note $note)
    {
        Media::where('model_type', get_class($note))
                ->where('model_id', $note->id)
                ->where('id', $request->media_id)
                ->first()
                ->delete();

        $note = new NoteResource($note);

        return apiResponse(200, "Attachment removed successfully", $note);
    }
}

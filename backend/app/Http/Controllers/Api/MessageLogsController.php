<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SendMessageRequest;
use App\Http\Resources\MessageLogResource;
use App\Models\Tenant\Contact;
use App\Models\Tenant\MessageLog;
use App\Services\MessageService;
use Illuminate\Http\Request;

class MessageLogsController extends Controller
{
    public function send(SendMessageRequest $request, MessageService $messageService)
    {
        $contact = Contact::findOrFail($request->contact_id);

        $log = $messageService->send(
            $contact,
            $request->type,
            $contact->phone_no,
            $request->message
        );

        return apiResponse(200, "Message sent successfully", $log);
    }

    public function getMessageLogs(Request $request, Contact $contact)
    {
        $logs = MessageLog::where("loggable_id", $contact->id)
            ->where("loggable_type", get_class($contact))
            ->orderBy('created_at', 'desc')
            ->get();

        $logs = MessageLogResource::collection($logs);

        return apiResponse(200, "Logs retrived successfully", $logs);
    }

    public function deleteMessageLog(MessageLog $messageLog)
    {
        $messageLog->delete();

        return apiResponse(200, "Message Deleted successfully");
    }
}

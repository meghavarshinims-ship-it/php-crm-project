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
            $request->phone_no,
            $request->message
        );

        return apiResponse(200, "Message sent successfully", $log);
    }

    public function getMessageLogs(Request $request, Contact $contact)
    {
        $logs = MessageLog::where("loggable_id", $contact->id)
            ->where("loggable_type", get_class($contact))
            ->where("type", $request->type)
            ->orderBy('created_at', 'asc') // chronological
            ->get();

        // Mark all incoming messages as read
        MessageLog::where("loggable_id", $contact->id)
            ->where("loggable_type", get_class($contact))
            ->where("direction", "incoming")
            ->where("is_read", false)
            ->update(['is_read' => true]);

        return apiResponse(200, "Logs retrieved successfully", MessageLogResource::collection($logs));
    }

    public function deleteMessageLog(MessageLog $messageLog)
    {
        $messageLog->delete();

        return apiResponse(200, "Message Deleted successfully");
    }

    public function receiveIncoming(Request $request)
    {
        $from = str_replace('whatsapp:', '', $request->input('From'));
        $body = $request->input('Body');

        $contact = Contact::where('phone_no', $from)->first();

        if (!$contact) {
            return response("Contact not found", 200);
        }

        $contact->messageLogs()->create([
            'type'      => str_contains($request->input('From'), 'whatsapp:')
                            ? MessageLog::TYPE_WHATSAPP
                            : MessageLog::TYPE_SMS,
            'to'        => config('services.twilio.from'),
            'message'   => $body,
            'status'    => true,
            'response'  => 'Incoming',
            'direction' => 'incoming',
            'is_read'   => false,
        ]);

        return apiResponse(200, "Message Added successfully");
    }
}

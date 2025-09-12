<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\MakeCallRequest;
use App\Http\Resources\CallResource;
use App\Models\Tenant\Call;
use App\Models\Tenant\Contact;
use App\Services\CallService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Twilio\TwiML\VoiceResponse;

class CallController extends Controller
{
    protected CallService $callService;

    public function __construct(CallService $callService)
    {
        $this->callService = $callService;
    }

    /** Fetch all calls (with filters, pagination) */
    public function getCalls(Request $request)
    {
        $calls = $this->callService->getCalls($request);
        return apiResponse(200, "Calls retrieved successfully", CallResource::collection($calls));
    }

    /** Make an outbound call */
    public function makeCall(MakeCallRequest $request)
    {
        $contact = Contact::findOrFail($request->contact_id);
        $call = $this->callService->makeCall($contact, $request->validated());

        return apiResponse(200, "Call initiated successfully", new CallResource($call));
    }

    /** Twilio status webhook */
    public function callStatus(Request $request)
    {
        return $this->callService->handleCallStatus($request->all())
            ? response('OK', 200)
            : response('Failed', 500);
    }

    /** Twilio recording webhook */
    public function recordingCallback(Request $request)
    {
        return $this->callService->handleRecordingCallback($request->all())
            ? response('OK', 200)
            : response('Failed', 500);
    }

    /** Incoming call → TwiML response */
    public function voiceResponse(Request $request)
    {
        $response = new VoiceResponse();
        $response->say('Hello! Welcome to our CRM.');
        $response->pause(['length' => 1]);
        $response->say('Please wait while we connect your call.');

        return response($response, 200)->header('Content-Type', 'text/xml');
    }

    /** Get recording for a call */
    public function getRecording(Call $call)
    {
        if (!$call->is_recorded) {
            return apiResponse(404, "No recording available", null);
        }

        return apiResponse(200, "Recording retrieved", [
            'recording_url' => $call->recording_url,
            'recording_duration' => $call->recording_duration,
            'recording_status' => $call->recording_status,
        ]);
    }

    /** Delete call log */
    public function deleteCallLog(Call $call)
    {
        $call->delete();
        return apiResponse(200, "Call log deleted", null);
    }

    /** Call stats for contact */
    public function getCallStats(Contact $contact)
    {
        return apiResponse(200, "Stats retrieved", $this->callService->getContactCallStats($contact));
    }

    public function endCall(Call $call)
    {
        $ended = $this->callService->endCall($call);

        return $ended
            ? apiResponse(200, "Call ended successfully", new CallResource($call->fresh()))
            : apiResponse(500, "Unable to end call", null);
    }

    /** Mute an active call */
    public function muteCall(Call $call)
    {
        return $this->callService->muteUnmuteCall($call, true)
            ? apiResponse(200, "Call muted successfully", new CallResource($call->fresh()))
            : apiResponse(500, "Unable to mute call", null);
    }

    /** Unmute an active call */
    public function unmuteCall(Call $call)
    {
        return $this->callService->muteUnmuteCall($call, false)
            ? apiResponse(200, "Call unmuted successfully", new CallResource($call->fresh()))
            : apiResponse(500, "Unable to unmute call", null);
}
}

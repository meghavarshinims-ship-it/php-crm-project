<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CallResource;
use App\Models\Tenant\Call;
use App\Models\Tenant\Contact;
use Illuminate\Http\Request;
use Twilio\Rest\Client;
use Twilio\Security\RequestValidator;

class CallController extends Controller
{
    public function getCalls(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $calls = Call::where("contact_id", $request->contact_id)
            ->orderBy('call_at', 'desc')
            ->paginate($limit);

        $calls = CallResource::collection($calls);

        return apiResponse(200, "Calls retrieved successfully", $calls);
    }

    public function makeCall(Request $request)
    {
        $request->validate([
            'contact_id' => 'required|exists:tenant.contacts,id',
            'phone_number' => 'required|string|regex:/^\+?[1-9]\d{1,14}$/',
        ]);

        $contact = Contact::findOrFail($request->contact_id);

        $twilioSid = config('services.twilio.sid');
        $twilioToken = config('services.twilio.token');
        $twilioFrom = config('services.twilio.from');

        $twilio = new Client($twilioSid, $twilioToken);

        try {
            $call = $twilio->calls->create(
                $request->phone_number, // To number
                $twilioFrom,        // From Twilio number
                [
                    "url" => route('twilio.voice-response'),
                    "record" => true, // Enable recording
                    "recordingStatusCallback" => route('twilio.recording-callback'),
                    "recordingStatusCallbackEvent" => ["completed"],
                    "statusCallback" => route('twilio.call-status'),
                    "statusCallbackEvent" => ["initiated", "ringing", "answered", "completed"],
                    "timeout" => 60,
                ]
            );

            // Save call log in DB
            $callLog = Call::create([
                'contact_id' => $contact->id,
                'from_number' => $twilioFrom,
                'to_number' => $request->phone_number,
                'sid' => $call->sid,
                'status' => $call->status,
                'call_at' => now(),
            ]);

            $callLog = new CallResource($callLog);

            return apiResponse(200, "Call initiated successfully", $callLog);
        } catch (\Twilio\Exceptions\RestException $e) {
            \Log::error('Twilio REST API error', [
                'contact_id' => $request->contact_id,
                'phone_number' => $request->phone_number,
                'error' => $e->getMessage(),
                'code' => $e->getCode(),
                'status_code' => $e->getStatusCode()
            ]);
            
            return apiResponse(500, 'Call failed: ' . $e->getMessage());
        } catch (\Exception $e) {
            \Log::error('Unexpected error during call', [
                'contact_id' => $request->contact_id,
                'error' => $e->getMessage()
            ]);
            
            return apiResponse(500, 'Call failed: Unexpected error occurred');
        }
    }

    public function recordingCallback(Request $request)
    {
        // if (!$this->validateTwilioSignature($request)) {
        //     return response('Unauthorized', 401);
        // }

        $call = Call::where('sid', $request->CallSid)->first();
        
        if ($call && $request->RecordingStatus === 'completed') {
            $call->update([
                'recording_url' => $request->RecordingUrl,
                'recording_sid' => $request->RecordingSid,
                'recording_duration' => $request->RecordingDuration,
            ]);
        }
        
        return response('<Response></Response>', 200)->header('Content-Type', 'application/xml');
    }

    public function recordingAction(Request $request)
    {
        $response = new \Twilio\TwiML\VoiceResponse();
        $response->say("Thank you for your call. Goodbye.", ["voice" => "alice"]);
        $response->hangup();
        
        return response($response, 200)->header('Content-Type', 'application/xml');
    }

    // Twilio webhook to update call status and duration
    public function callStatus(Request $request)
    {
        // if (!$this->validateTwilioSignature($request)) {
        //     return response('Unauthorized', 401);
        // }

        $call = Call::where('sid', $request->CallSid)->first();

        if ($call) {
            $call->update([
                'status' => $request->CallStatus,
                'duration' => $request->CallDuration ?? 0,
            ]);
        }

        return response('<Response></Response>', 200)->header('Content-Type', 'application/xml');

    }

    // Twilio voice response (TwiML)
    public function voiceResponse()
    {
        $response = new \Twilio\TwiML\VoiceResponse();
    
        // Start recording
        $response->record([
            'action' => route('twilio.recording-action'),
            'maxLength' => 3600, // 1 hour max
            'playBeep' => true,
            'recordingStatusCallback' => route('twilio.recording-callback'),
        ]);
        
        // Fallback message
        $response->say("This call will be recorded. Please leave your message after the beep.", 
            ["voice" => "alice"]);
        
        return response($response, 200)->header('Content-Type', 'application/xml');
    }

    public function deleteCallLog(Call $call)
    {
        $call->delete();

        return apiResponse(200, "Call deleted successfully");
    }

    // Validate Twilio webhook signature for security
    private function validateTwilioSignature(Request $request)
    {
        $twilioSignature = $request->header('X-Twilio-Signature');
        
        if (!$twilioSignature) {
            return false;
        }

        $url = $request->fullUrl();
        $postVars = $request->all();
        $authToken = config('services.twilio.token');
        
        $validator = new RequestValidator($authToken);
        
        return $validator->validate($twilioSignature, $url, $postVars);
    }

    // Get call recording download URL
    public function getRecording(Call $call)
    {
        if (!$call->recording_url) {
            return apiResponse(404, "Recording not found for this call");
        }

        return apiResponse(200, "Recording URL retrieved successfully", [
            'recording_url' => $call->recording_url,
            'recording_duration' => $call->recording_duration,
            'download_url' => $call->recording_url . '.mp3'
        ]);
    }
}
<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\MakeCallRequest;
use App\Http\Resources\CallResource;
use App\Models\Company as MasterCompany;
use Illuminate\Support\Facades\Config;
use App\Models\Tenant\Call;
use App\Models\Tenant\Company;
use Illuminate\Support\Facades\DB;
use Twilio\Jwt\AccessToken;
use Twilio\Jwt\Grants\VoiceGrant;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Integration;
use App\Services\CallService;
use Illuminate\Http\Request;
use Twilio\Jwt\ClientToken;
use Twilio\TwiML\VoiceResponse;

class CallController extends Controller
{
    protected CallService $callService;

    public function __construct(CallService $callService)
    {
        $this->callService = $callService;
    }

    public function getCalls(Request $request)
    {
        $calls = $this->callService->getCalls($request);
        return apiResponse(200, "Calls retrieved successfully", CallResource::collection($calls));
    }

    public function callStatus(Request $request)
    {
        return $this->callService->handleCallStatus($request->all())
            ? response('OK', 200)
            : response('Failed', 500);
    }

    public function recordingCallback(Request $request)
    {
        return $this->callService->handleRecordingCallback($request->all())
            ? response('OK', 200)
            : response('Failed', 500);
    }

    public function voiceResponse(Request $request)
    {
        $response = new \Twilio\TwiML\VoiceResponse();
    
        $to = $request->input('To');
        $tenant = $request->input('tenant');
        $contactId = $request->input('contact_id');
        $from = $request->input('from_no');
    
        if ($to) {
            $dial = $response->dial('', [
                'callerId' => $from,
                'record'   => 'record-from-answer',
                'recordingStatusCallback' => route('twilio.recording-callback')
                    . '?tenant=' . urlencode($tenant)
                    . '&contact_id=' . urlencode($contactId),
                'recordingStatusCallbackMethod' => 'POST',
                'recordingStatusCallbackEvent'  => 'in-progress completed',
            ]);
            
            $dial->number($to, [
                'statusCallback'      => route('twilio.call-status')
                    . '?tenant=' . urlencode($tenant)
                    . '&contact_id=' . urlencode($contactId),
                'statusCallbackEvent' => 'initiated ringing answered completed',
                'statusCallbackMethod'=> 'POST',
            ]);

            $response->record([
                'transcribe' => true,
                'transcribeCallback' => route('twilio.transcription-callback')
                    . '?tenant=' . urlencode($tenant)
                    . '&contact_id=' . urlencode($contactId),
            ]);
        } else {
            $response->say("No destination number provided.");
        }
    
        return response($response, 200)->header('Content-Type', 'text/xml');
    }
    
    public function getRecording(Call $call)
    {
        if (!$call->is_recorded) {
            return apiResponse(404, "No recording available", null);
        }

        return apiResponse(200, "Recording retrieved", [
            'recording_url'     => $call->recording_url,
            'recording_duration'=> $call->recording_duration,
            'recording_status'  => $call->recording_status,
        ]);
    }

    public function deleteCallLog(Call $call)
    {
        $call->delete();
        return apiResponse(200, "Call log deleted", null);
    }

    public function getCallStats(Contact $contact)
    {
        return apiResponse(200, "Stats retrieved", $this->callService->getContactCallStats($contact));
    }

    public function transcriptionCallback(Request $request)
    {
        return $this->callService->handleTranscriptionCallback($request->all())
            ? response('OK', 200)
            : response('Failed', 500);
    }

    /** Browser agents need a Twilio token */
    public function getToken(Request $request)
    {
        $integration = Integration::where("provider", Integration::PROVIDER_TWILIO)->first();

        if (!$integration) {
            return response()->json([
                "code" => 422,
                "message" => "First setup twilio account!",
                "data" => $integration,
            ], 422);
        }

        $value = json_decode($integration->value);

        $accountSid = $value->TWILIO_SID;
        $apiKey     = $value->TWILIO_API_KEY;
        $apiSecret  = $value->TWILIO_API_SECRET;
        $appSid     = $value->TWILIO_APP_SID;

        // Token valid for 1 hour
        $token = new AccessToken($accountSid, $apiKey, $apiSecret, 3600);

        // Give browser client a unique identity (agent email, user id, etc.)
        $identity = $request->user()->work_email ?? 'agent';
        $token->setIdentity($identity);

        // Voice grant
        $voiceGrant = new VoiceGrant();
        $voiceGrant->setOutgoingApplicationSid($appSid);

        $token->addGrant($voiceGrant);

        return response()->json([
            'identity' => $identity,
            'token' => $token->toJWT(),
        ]);
    }
}

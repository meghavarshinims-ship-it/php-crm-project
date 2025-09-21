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

    public function makeCall(MakeCallRequest $request)
    {
        $contact = Contact::findOrFail($request->contact_id);

        // tenant fetching manually through model
        $company = Company::first();
        $masterCompany = $company->masterCompany;
        $tenant = $masterCompany->identifier;

        $call = $this->callService->makeCall($contact, $request->validated(), $tenant);

        return apiResponse(200, "Call initiated successfully", new CallResource($call));
    }

    public function callStatus(Request $request)
    {
        // $company = MasterCompany::on('mysql')->where('identifier', $tenant)->first();
        // Config::set('database.connections.tenant.database', $company->database_name);
        // DB::purge('tenant');
        // DB::reconnect('tenant');
        return $this->callService->handleCallStatus($request->all())
            ? response('OK', 200)
            : response('Failed', 500);
    }

    public function recordingCallback(Request $request)
    {
        // $tenant = $request->query('tenant');

        // $company = MasterCompany::on('mysql')->where('identifier', $tenant)->first();
        // Config::set('database.connections.tenant.database', $company->database_name);
        // DB::purge('tenant');
        // DB::reconnect('tenant');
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
    
        if ($to) {
            $dial = $response->dial('', [
                'callerId' => config('services.twilio.from'),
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

    public function endCall(Call $call)
    {
        return $this->callService->endCall($call)
            ? apiResponse(200, "Call ended successfully", new CallResource($call->fresh()))
            : apiResponse(500, "Unable to end call", null);
    }

    public function muteCall(Call $call)
    {
        return $this->callService->muteUnmuteCall($call, true)
            ? apiResponse(200, "Call muted successfully", new CallResource($call->fresh()))
            : apiResponse(500, "Unable to mute call", null);
    }

    public function unmuteCall(Call $call)
    {
        return $this->callService->muteUnmuteCall($call, false)
            ? apiResponse(200, "Call unmuted successfully", new CallResource($call->fresh()))
            : apiResponse(500, "Unable to unmute call", null);
    }

    /** Browser agents need a Twilio token */
    public function getToken(Request $request)
    {
        $accountSid = config('services.twilio.sid');
        $apiKey     = config('services.twilio.api_key');
        $apiSecret  = config('services.twilio.api_secret');
        $appSid     = config('services.twilio.app_sid');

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

<?php

namespace App\Services;

use App\Models\Tenant\Call;
use App\Models\Tenant\Company;
use App\Models\Tenant\Contact;
use Illuminate\Support\Facades\Log;
use Twilio\Rest\Client as TwilioClient;
use Twilio\TwiML\VoiceResponse;

class CallService
{
    protected TwilioClient $twilioClient;
    protected string $fromNumber;

    public function __construct()
    {
        $this->twilioClient = new TwilioClient(
            config('services.twilio.sid'),
            config('services.twilio.token')
        );
        $this->fromNumber = config('services.twilio.from');
    }

    /** Make an outbound call */
    public function makeCall(Contact $contact, array $data): Call
    {
        try {
            // get current tenant identifier from request (set by IdentifyTenant middleware)
            $company = Company::first();
            $masterCompany = $company->masterCompany;
            $tenant = $masterCompany->identifier;

            $callParams = [
                'from' => $data['from_number'] ?? $this->fromNumber,
                'to' => $data['to_number'],
                'statusCallback' => route('twilio.call-status', ['tenant' => $tenant]),
                'statusCallbackEvent' => ['initiated', 'ringing', 'answered', 'completed'],
                'statusCallbackMethod' => 'POST',
            ];

            if (!empty($data['record_call'])) {
                $callParams['record'] = true;
                $callParams['recordingStatusCallback'] = route('twilio.recording-callback', ['tenant' => $tenant]);
            }

            if (!empty($data['twiml_url'])) {
                $callParams['url'] = $data['twiml_url'];
            } else {
                $callParams['url'] = route('twilio.voice-response', ['tenant' => $tenant]);
            }

            $twilioCall = $this->twilioClient->calls->create(
                $callParams['to'],
                $callParams['from'],
                $callParams
            );

            return $contact->calls()->create([
                'twilio_call_sid' => $twilioCall->sid,
                'from_number' => $callParams['from'],
                'to_number' => $data['to_number'],
                'direction' => 'outbound-api',
                'status' => $twilioCall->status ?? 'initiated',
                'call_type' => 'outbound-api',
                'is_recorded' => $data['record_call'] ?? false,
                'twilio_response' => $twilioCall->toArray(),
            ]);
        } catch (\Exception $e) {
            Log::error('Call failed', ['error' => $e->getMessage()]);
            return $contact->calls()->create([
                'from_number' => $data['from_number'] ?? $this->fromNumber,
                'to_number' => $data['to_number'],
                'direction' => 'outbound-api',
                'status' => 'failed',
                'is_recorded' => false,
                'twilio_response' => ['error' => $e->getMessage()],
            ]);
        }
    }


    /** Handle call status update */
    public function handleCallStatus(array $data): bool
    {
        $call = Call::where('twilio_call_sid', $data['CallSid'] ?? null)->first();
        if (!$call) return false;

        $updateData = ['status' => $data['CallStatus']];
        if (isset($data['CallDuration'])) $updateData['duration'] = $data['CallDuration'];
        if (isset($data['CallPrice'])) $updateData['price'] = $data['CallPrice'];

        if (in_array($data['CallStatus'], ['completed', 'failed', 'busy', 'no-answer', 'canceled'])) {
            $updateData['call_end_time'] = now();
        }
        if ($data['CallStatus'] === 'answered') {
            $updateData['call_start_time'] = now();
        }

        $call->update($updateData);
        return true;
    }

    /** Handle recording callback */
    public function handleRecordingCallback(array $data): bool
    {
        $call = Call::where('twilio_call_sid', $data['CallSid'] ?? null)->first();
        if (!$call) return false;

        $call->update([
            'recording_sid' => $data['RecordingSid'] ?? null,
            'recording_url' => $data['RecordingUrl'] ?? null,
            'recording_duration' => $data['RecordingDuration'] ?? null,
            'recording_status' => $data['RecordingStatus'] ?? null,
            'is_recorded' => true,
        ]);

        return true;
    }

    /** Default TwiML */
    private function defaultTwiML(): string
    {
        $response = new VoiceResponse();
        $response->say('Hello! This is a call from your CRM.');
        $response->pause(['length' => 1]);
        $response->say('Goodbye!');
        return $response;
    }

    /** Get calls with filters/pagination */
    public function getCalls($request)
    {
        $query = Call::with('contact');
        if ($request->filled('contact_id')) $query->where('contact_id', $request->contact_id);
        if ($request->filled('status')) $query->where('status', $request->status);
        return $query->orderBy('created_at', 'desc')->paginate($request->get('per_page', 15));
    }

    /** Call stats */
    public function getContactCallStats(Contact $contact): array
    {
        $calls = $contact->calls;
        return [
            'total_calls' => $calls->count(),
            'incoming' => $calls->where('direction', 'inbound')->count(),
            'outgoing' => $calls->where('direction', 'outbound-api')->count(),
            'answered' => $calls->whereIn('status', ['answered', 'completed'])->count(),
            'missed' => $calls->whereIn('status', ['no-answer', 'busy', 'failed'])->count(),
            'total_duration' => $calls->sum('duration'),
            'recorded' => $calls->where('is_recorded', true)->count(),
        ];
    }

    public function endCall(Call $call): bool
    {
        try {
            $this->twilioClient->calls($call->twilio_call_sid)
                ->update(['status' => 'completed']);

            $call->update([
                'status' => 'completed',
                'call_end_time' => now(),
            ]);

            return true;
        } catch (\Exception $e) {
            Log::error("Failed to end call", ['error' => $e->getMessage()]);
            return false;
        }
    }

    public function muteUnmuteCall(Call $call, bool $mute): bool
    {
        try {
            $this->twilioClient->calls($call->twilio_call_sid)
                ->update(['muted' => $mute]);

            $call->update(['is_muted' => $mute]); // add `is_muted` column in calls table if needed
            return true;
        } catch (\Exception $e) {
            Log::error("Failed to " . ($mute ? "mute" : "unmute") . " call", [
                'error' => $e->getMessage(),
                'call_sid' => $call->twilio_call_sid,
            ]);
            return false;
        }
    }
}

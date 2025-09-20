<?php

namespace App\Services;

use App\Models\Tenant\Call;
use App\Models\Tenant\Contact;
use Illuminate\Support\Facades\Log;
use Twilio\Rest\Client as TwilioClient;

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

    /** Get calls with filters/pagination */
    public function getCalls($request)
    {
        $query = Call::with('contact');
        if ($request->filled('contact_id')) {
            $query->where('contact_id', $request->contact_id);
        }
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        return $query->orderBy('created_at', 'desc')
                     ->paginate($request->get('per_page', 15));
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

    /** Make an outbound call */
    public function makeCall(Contact $contact, array $data, string $tenant): Call
    {
        try {
            $toNumber = $data['to_number'];

            $params = [
                'url' => route('twilio.voice-response') . '?tenant=' . $tenant,
                'statusCallback' => route('twilio.call-status') . '?tenant=' . $tenant,
                'recordingStatusCallback' => route('twilio.recording-callback') . '?tenant=' . $tenant,
                'statusCallbackMethod' => 'POST',
            ];

            if (!empty($data['record_call'])) {
                $params['record'] = true;
                $params['recordingStatusCallback'] = route('twilio.recording-callback', ['tenant' => $tenant]);
            }

            // ✅ Call only ONCE (no double ringing)
            $twilioCall = $this->twilioClient->calls->create(
                $toNumber,
                $this->fromNumber,
                $params
            );

            return $contact->calls()->create([
                'twilio_call_sid' => $twilioCall->sid,
                'from_number'     => $this->fromNumber,
                'to_number'       => $toNumber,
                'direction'       => 'outbound-api',
                'status'          => $twilioCall->status ?? 'initiated',
                'call_type'       => 'outbound-api',
                'is_recorded'     => $data['record_call'] ?? false,
                'twilio_response' => $twilioCall->toArray(),
            ]);
        } catch (\Exception $e) {
            Log::error('Call failed', ['error' => $e->getMessage()]);
            return $contact->calls()->create([
                'from_number'     => $this->fromNumber,
                'to_number'       => $data['to_number'],
                'direction'       => 'outbound-api',
                'status'          => 'failed',
                'is_recorded'     => false,
                'twilio_response' => ['error' => $e->getMessage()],
            ]);
        }
    }

    public function handleCallStatus(array $data): bool
    {
        // saving parent call sid instead of call sid because we are not getting call sid in recording callback
        
        $call = Call::where('twilio_call_sid', $data['ParentCallSid'] ?? null)->first();

        if (!$call) {
            // No row? Create one now
            $call = Call::create([
                "contact_id"      => $data["contact_id"],
                'twilio_call_sid' => $data['ParentCallSid'],
                'from_number'     => $data['From'] ?? null,
                'to_number'       => $data['To'] ?? null,
                'status'          => $data['CallStatus'] ?? 'initiated',
                'direction'       => str_contains($data['Direction'] ?? '', 'inbound') ? 'inbound' : 'outbound-api',
                'call_type'       => 'webrtc',
                'twilio_response'  => $data
            ]);
        }

        // Update status as usual
        $updateData = ['status' => $data['CallStatus']];

        // set start time when answered
        if ($data['CallStatus'] === 'answered') {
            $updateData['call_start_time'] = now();
        }
    
        // only update duration when completed
        if ($data['CallStatus'] === 'completed') {
            $updateData['call_end_time'] = now();
            $updateData['duration'] = $data['CallDuration'] ?? 0;
        }
    
        $call->update($updateData);
        return true;
    }

    public function handleRecordingCallback(array $data): bool
    {
        // saving parent call sid instead of call sid because we are not getting call sid in recording callback
        
        $call = Call::where('twilio_call_sid', $data['CallSid'] ?? null)->first();

        if (!$call) {
            $call = Call::create([
                "contact_id"      => $data["contact_id"],
                'twilio_call_sid' => $data['CallSid'],
                'from_number'     => $data['From'] ?? null,
                'to_number'       => $data['To'] ?? null,
                'status'          => 'recording',
                'direction'       => 'outbound-api',
                'call_type'       => 'webrtc',
                'twilio_response'  => $data
            ]);
        }

        $call->update([
            'recording_sid'     => $data['RecordingSid'] ?? null,
            'recording_url'     => $data['RecordingUrl'] ?? null,
            'recording_duration'=> $data['RecordingDuration'] ?? null,
            'recording_status'  => $data['RecordingStatus'] ?? null,
            'is_recorded'       => true,
        ]);

        return true;
    }

    public function endCall(Call $call): bool
    {
        try {
            $this->twilioClient->calls($call->twilio_call_sid)
                ->update(['status' => 'completed']);

            $call->update([
                'status'        => 'completed',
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

            $call->update(['is_muted' => $mute]);
            return true;
        } catch (\Exception $e) {
            Log::error("Failed to " . ($mute ? "mute" : "unmute") . " call", [
                'error'    => $e->getMessage(),
                'call_sid' => $call->twilio_call_sid,
            ]);
            return false;
        }
    }
}

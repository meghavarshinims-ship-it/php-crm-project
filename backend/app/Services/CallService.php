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

            auditRelationChange($call?->contact, 'updated', 'calls', null, 'Call connected', false);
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
    
        Call::disableAuditing();
        $call->update($updateData);
        Call::enableAuditing();

        Contact::disableAuditing();
            $call?->contact?->update([
                "last_contacted_at" => now()
            ]);
        Contact::enableAuditing();
        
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

            auditRelationChange($call?->contact, 'updated', 'calls', null, 'Call connected', false);
        }

        Call::disableAuditing();
        $call->update([
            'recording_sid'     => $data['RecordingSid'] ?? null,
            'recording_url'     => $data['RecordingUrl'] ?? null,
            'recording_duration'=> $data['RecordingDuration'] ?? null,
            'recording_status'  => $data['RecordingStatus'] ?? null,
            'is_recorded'       => true,
        ]);
        Call::enableAuditing();

        Contact::disableAuditing();
            $call?->contact?->update([
                "last_contacted_at" => now()
            ]);
        Contact::enableAuditing();

        return true;
    }

    public function handleTranscriptionCallback(array $data): bool
    {
        // Twilio sends TranscriptionSid, TranscriptionUrl, TranscriptionStatus, etc.
        logger("hi from transcription", $data);

        $call = Call::where('twilio_call_sid', $data['CallSid'] ?? null)->first();

        if (!$call) {
            return false; // we only update existing call
        }

        Call::disableAuditing();
        $call->update([
            'transcription_sid'  => $data['TranscriptionSid'] ?? null,
            'transcription_url'  => $data['TranscriptionUrl'] ?? null,
            'transcription_status' => $data['TranscriptionStatus'] ?? null,
            // if you wanted text: 'transcription_text' => $data['TranscriptionText'] ?? null,
        ]);
        Call::enableAuditing();

        Contact::disableAuditing();
            $call?->contact?->update([
                "last_contacted_at" => now()
            ]);
        Contact::enableAuditing();

        return true;
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CallResource;
use App\Models\Tenant\Call;
use App\Models\Tenant\Contact;
use Illuminate\Http\Request;
use Twilio\Rest\Client;

class CallController extends Controller
{
    public function getCalls(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $calls = Call::where("contact_id", $request->contact_id)
            ->paginate($limit);

        $calls = CallResource::collection($calls);

        return apiResponse(200, "Calls retrived successfully", $calls);
    }

    public function makeCall(Request $request)
    {
        $request->validate([
            'contact_id' => 'required|exists:contacts,id',
        ]);

        $contact = Contact::findOrFail($request->contact_id);

        $twilioSid = config('services.twilio.sid');
        $twilioToken = config('services.twilio.token');
        $twilioFrom = config('services.twilio.from');

        $twilio = new Client($twilioSid, $twilioToken);

        try {
            $call = $twilio->calls->create(
                $contact->phone_no, // To number
                $twilioFrom,        // From Twilio number
                [
                    "url" => route('twilio.voice-response') // URL that returns TwiML instructions
                ]
            );

            // Save call log in DB
            $callLog = Call::create([
                'contact_id' => $contact->id,
                'from_number' => $twilioFrom,
                'to_number' => $contact->phone_no,
                'sid' => $call->sid,
                'status' => $call->status,
                'call_at' => now(),
            ]);

            $callLog = new CallResource($callLog);

            return apiResponse(200, "Call initiated successfully", $callLog);
        } catch (\Exception $e) {
            return apiResponse(500, 'Call failed: ' . $e->getMessage());
        }
    }

    // Twilio webhook to update call status and duration
    public function callStatus(Request $request)
    {
        $call = Call::where('sid', $request->CallSid)->first();

        if ($call) {
            $call->update([
                'status' => $request->CallStatus,
                'duration' => $request->CallDuration,
            ]);
        }

        return apiResponse(200, "OK");
    }

    // Twilio voice response (TwiML) if needed
    public function voiceResponse()
    {
        $response = new \Twilio\TwiML\VoiceResponse();
        $response->say("This is a test call from your CRM system.", ["voice" => "alice"]);

        return apiResponse(200, "Voice Response", $response);

        // return response($response, 200)->header('Content-Type', 'application/xml');
    }

    public function deleteCallLog(Call $call)
    {
        $call->delete();

        return apiResponse(200, "Call Deleted successfully");
    }
}

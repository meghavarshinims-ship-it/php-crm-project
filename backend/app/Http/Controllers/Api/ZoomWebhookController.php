<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Tenant\CalendarAppointment;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use App\Models\Company;
use Carbon\Carbon;

class ZoomWebhookController extends Controller
{
    public function handle(Request $request)
    {
        // 1. Handle URL Validation
        if ($request->input('event') === 'endpoint.url_validation') {
            $plainToken = $request->input('payload.plainToken');
            $secretToken = config('services.zoom.webhook_secret');

            if (!$secretToken) {
                Log::error('Zoom Webhook Secret not configured');
                return response()->json(['message' => 'Secret not configured'], 500);
            }

            $encryptedToken = hash_hmac('sha256', $plainToken, $secretToken);

            return response()->json([
                'plainToken' => $plainToken,
                'encryptedToken' => $encryptedToken
            ]);
        }

        // 2. Handle Events
        $event = $request->input('event');
        $payload = $request->input('payload');
        $object = $payload['object'] ?? null;

        if (!$object || !isset($object['id'])) {
            return response()->json(['message' => 'No object ID'], 200);
        }

        // 3. Find Tenant and Appointment
        $meetingId = $object['id'];
        $found = false;

        // Iterate through all tenants to find the meeting
        // (Since Zoom Webhooks are global and don't pass tenant context)
        $companies = Company::all();

        foreach ($companies as $company) {
            $dbName = $company->database_name; 
            if (!$dbName) continue;

            try {
                Config::set('database.connections.tenant.database', $dbName);
                DB::purge('tenant');
                DB::reconnect('tenant');

                $appointment = CalendarAppointment::where('zoom_meeting_id', $meetingId)->first();

                if ($appointment) {
                    // Appointment found in this tenant
                    try {
                        switch ($event) {
                            case 'meeting.updated':
                                $this->handleMeetingUpdated($appointment, $object);
                                break;
                            case 'meeting.deleted':
                                $this->handleMeetingDeleted($appointment);
                                break;
                        }
                        Log::info("Zoom Webhook: Processed event '$event' for meeting $meetingId in tenant '{$company->identifier}'");
                    } catch (\Exception $e) {
                        Log::error('Zoom Webhook Error: ' . $e->getMessage());
                    }
                    $found = true;
                    break; // Stop looking
                }
            } catch (\Exception $ex) {
                // Ignore connection errors and continue to next tenant
                continue;
            }
        }

        if (!$found) {
             return response()->json(['message' => 'Appointment not found in any tenant'], 200);
        }

        return response()->json(['message' => 'Webhook received']);
    }

    private function handleMeetingUpdated(CalendarAppointment $appointment, $object)
    {
        // Update fields if changed
        if (isset($object['topic'])) {
            $appointment->appointment_title = $object['topic'];
        }
        
        if (isset($object['start_time']) && isset($object['timezone'])) {
             // Zoom sends time in start_time (local) + timezone
             $startTime = Carbon::parse($object['start_time'], $object['timezone'])->setTimezone('UTC');
             $appointment->start_time = $startTime;
             
             if (isset($object['duration'])) {
                 $appointment->end_time = $startTime->copy()->addMinutes($object['duration']);
             }
        } elseif (isset($object['start_time'])) {
             // Fallback if no timezone (usually Zoom provides both or UTC ISO)
             $appointment->start_time = Carbon::parse($object['start_time'])->setTimezone('UTC');
              if (isset($object['duration'])) {
                 $appointment->end_time = Carbon::parse($object['start_time'])->setTimezone('UTC')->addMinutes($object['duration']);
             }
        }

        if (isset($object['agenda'])) {
            $appointment->additional_info = $object['agenda'];
        }

        $appointment->save();
    }

    private function handleMeetingDeleted(CalendarAppointment $appointment)
    {
        $appointment->delete(); // Soft delete
    }
}

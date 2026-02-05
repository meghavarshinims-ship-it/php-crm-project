<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Tenant\Integration;
use App\Models\Tenant\CalendarAppointment;
use App\Models\Company;
use Google\Client as GoogleClient;
use Google\Service\Calendar as GoogleService;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class GoogleCalendarWebhookController extends Controller
{
    public function handle(Request $request)
    {
        $channelId = $request->header('X-Goog-Channel-ID');
        $resourceState = $request->header('X-Goog-Resource-State');

        Log::info("Google Webhook Received", ['channel_id' => $channelId, 'state' => $resourceState]);

        if ($resourceState === 'sync') {
             return response('Sync OK', 200);
        }

        // Handle Tenancy via Query Param 
        $tenantIdentifier = $request->query('tenant');
        if ($tenantIdentifier) {
             $company = Company::where('identifier', $tenantIdentifier)->first();
             if ($company) {
                 Config::set('database.connections.tenant.database', $company->database_name);
                 DB::purge('tenant');
                 DB::reconnect('tenant');
             }
        }

        // Find Integration by Channel ID (stored in 'key' for fast lookup)
        $watchKey = 'watch_channel_' . $channelId;
        $integration = Integration::where('provider', 'google_calendar')
            ->where('key', $watchKey)
            ->first();

        if (!$integration) {
            Log::warning("Google Webhook: No integration found for channel " . $channelId);
            return response()->json(['message' => 'Channel not found'], 404);
        }

        // Decrypt watch data
        try {
            $watchData = json_decode(Crypt::decryptString($integration->value), true);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Invalid integration data'], 500);
        }

        $userId = $integration->master_id;
        $syncToken = $watchData['syncToken'] ?? null;
        $calendarId = $watchData['calendarId'] ?? 'primary';

        // Get Credentials Integration for API Access
        $credsIntegration = Integration::getDefault('google_calendar', $userId);
        if (!$credsIntegration) {
             $credsIntegration = Integration::where('provider', 'google_calendar')
                ->where('master_id', $userId)
                ->where('key', 'credentials')
                ->first();
        }
        
        if (!$credsIntegration) {
             return response()->json(['message' => 'Credentials not found'], 404);
        }

        // Setup Client
        $client = $this->getClient($credsIntegration);
        if (!$client) {
             return response()->json(['message' => 'Failed to initialize client'], 500);
        }
        $service = new GoogleService($client);

        // Fetch Incremental Changes
        $params = [
            'calendarId' => $calendarId,
            'singleEvents' => true, 
        ];
        if ($syncToken) {
            $params['syncToken'] = $syncToken;
        }

        try {
            $events = $service->events->listEvents($calendarId, $params);
        } catch (\Google\Service\Exception $e) {
            if ($e->getCode() == 410) {
                 Log::error("Google Sync Token Invalid (410). Full sync required.");
                 // Reset sync token to perform full sync next time (or now)? 
                 // Removing sync token performs full list.
                 unset($params['syncToken']);
                 $events = $service->events->listEvents($calendarId, $params);
            } else {
                Log::error('Google Events List Failed: ' . $e->getMessage());
                return response()->json(['message' => 'Google API Error'], 500);
            }
        }

        $nextSyncToken = $events->getNextSyncToken();

        // Process Items
        foreach ($events->getItems() as $event) {
            $this->processEvent($event);
        }

        // Update Sync Token
        $watchData['syncToken'] = $nextSyncToken;
        $integration->update(['value' => Crypt::encryptString(json_encode($watchData))]);

        return response('OK', 200);
    }
    
    private function processEvent($googleEvent) {
        $googleId = $googleEvent->getId();
        $status = $googleEvent->getStatus(); // confirmed, tentative, cancelled

        // Find associated CRM appointment
        $appointment = CalendarAppointment::where('google_event_id', $googleId)->first();

        // Only sync updates for known appointments (as per requirement)
        if (!$appointment) {
            return;
        }
        
        if ($status === 'cancelled') {
            Log::info("Google Webhook: Deleting appointment {$appointment->id} due to Google cancellation");
            $appointment->delete();
            return;
        }
        
        // Update details
        $title = $googleEvent->getSummary();
        $desc = $googleEvent->getDescription();
        
        // Handle Date/DateTime
        $startObj = $googleEvent->getStart();
        $endObj = $googleEvent->getEnd();
        
        $start = $startObj->getDateTime() ?: $startObj->getDate();
        $end = $endObj->getDateTime() ?: $endObj->getDate();
        
        // Update fields
        $appointment->appointment_title = $title;
        $appointment->additional_info = $desc;
        
        // Parse and convert to UTC
        $appointment->start_time = Carbon::parse($start)->setTimezone('UTC');
        $appointment->end_time = Carbon::parse($end)->setTimezone('UTC');
        
        $appointment->save();
        Log::info("Google Webhook: Updated appointment {$appointment->id}");
    }

    private function getClient($integration)
    {
        try {
            $data = json_decode(Crypt::decryptString($integration->value), true);
            
            $client = new GoogleClient();
            $client->setClientId(config('services.google_calendar.client_id'));
            $client->setClientSecret(config('services.google_calendar.client_secret'));
            $client->setAccessType('offline');
            
            $client->setAccessToken($data['access_token']);

            // Refresh if expired
            if ($client->isAccessTokenExpired()) {
                if (isset($data['refresh_token'])) {
                    $newToken = $client->fetchAccessTokenWithRefreshToken($data['refresh_token']);
                     if (!isset($newToken['error'])) {
                        $data['access_token'] = $newToken['access_token'];
                        $data['expires_in'] = $newToken['expires_in'];
                        $data['created'] = time();
                        $integration->update(['value' => Crypt::encryptString(json_encode($data))]);
                    }
                }
            }
            
            return $client;
        } catch (\Exception $e) {
            Log::error("Google Client Init Failed: " . $e->getMessage());
            return null;
        }
    }
}

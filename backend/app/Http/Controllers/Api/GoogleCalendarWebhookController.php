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

        Log::info("Google Webhook Hit: Start", [
            'channel_id' => $channelId, 
            'state' => $resourceState, 
            'headers' => $request->headers->all()
        ]);

        if ($resourceState === 'sync') {
             Log::info("Google Webhook: Sync request received. Returning 200 OK.");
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
                 Log::info("Google Webhook: Switched to tenant DB", ['tenant' => $tenantIdentifier]);
             } else {
                 Log::error("Google Webhook: Tenant not found", ['tenant' => $tenantIdentifier]);
             }
        }

        // Find Integration by Channel ID (stored in 'key' for fast lookup)
        $watchKey = 'watch_channel_' . $channelId;
        $integration = Integration::where('provider', 'google_calendar')
            ->where('key', $watchKey)
            ->first();

        if (!$integration) {
            Log::warning("Google Webhook: No integration found for channel $channelId");
            return response()->json(['status' => 'ignored'], 200);
        }
        
        Log::info("Google Webhook: Found Integration", [
            'integration_row_id' => $integration->id,
            'user_id' => $integration->master_id,
            'channel_id' => $channelId
        ]);

        // Decrypt watch data
        try {
            $watchData = json_decode(Crypt::decryptString($integration->value), true);
        } catch (\Exception $e) {
            Log::error("Google Webhook: Failed to decrypt integration value");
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
             Log::error("Google Webhook: Credentials integration not found for user", ['user_id' => $userId]);
             return response()->json(['message' => 'Credentials not found'], 404);
        }

        // Setup Client
        $client = $this->getClient($credsIntegration);
        if (!$client) {
             Log::error("Google Webhook: Failed to initialize Google Client");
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
            Log::info("Google Webhook: Fetching events with syncToken", ['syncToken' => $syncToken]);
        } else {
            Log::info("Google Webhook: No syncToken, performing full sync");
        }

        $nextSyncToken = null;
        $totalItemsProcessed = 0;

        while (true) {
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

            $items = $events->getItems();
            $itemCount = count($items);
            $totalItemsProcessed += $itemCount;

            Log::info("Google Webhook: Processing page with " . $itemCount . " changed items");

            // Process Items
            foreach ($items as $event) {
                $this->processEvent($event);
            }

            $pageToken = $events->getNextPageToken();
            if ($pageToken) {
                $params['pageToken'] = $pageToken;
                Log::info("Google Webhook: Fetching next page of events");
            } else {
                $nextSyncToken = $events->getNextSyncToken();
                break;
            }
        }

        Log::info("Google Webhook: Total items processed: " . $totalItemsProcessed);

        // Update Sync Token
        if ($nextSyncToken) {
            $watchData['syncToken'] = $nextSyncToken;
            $integration->update(['value' => Crypt::encryptString(json_encode($watchData))]);
            Log::info("Google Webhook: Updated syncToken", ['nextSyncToken' => substr($nextSyncToken, 0, 10) . '...']);
        } else {
            Log::warning("Google Webhook: No nextSyncToken received from Google");
        }

        return response('OK', 200);
    }
    
    private function processEvent($googleEvent) {
        $googleId = $googleEvent->getId();
        $status = $googleEvent->getStatus(); // confirmed, tentative, cancelled

        Log::info("Google Webhook: Processing Event", ['google_id' => $googleId, 'status' => $status]);

        // Find associated CRM appointment
        $appointment = CalendarAppointment::where('google_event_id', $googleId)->first();

        // 2. Handle Recurring Events: Google sends ID_TIMESTAMP (e.g., abc_20230101)
        // If exact match fails, try stripping the suffix to find the Master event
        if (!$appointment && strpos($googleId, '_') !== false) {
            $parts = explode('_', $googleId);
            // The last part is usually the timestamp, everything before is the ID
            // BUT, safe way is to take everything before the LAST underscore
            array_pop($parts); 
            $baseId = implode('_', $parts);
            
            Log::info("Google Webhook: Exact match failed. Searching for Base ID: {$baseId} (Original: {$googleId})");

            $appointment = CalendarAppointment::where('google_event_id', $baseId)->first();
            if ($appointment) {
                Log::info("Google Webhook: Found Master recurring event for instance {$googleId} using Base ID {$baseId}");
            } else {
                 Log::info("Google Webhook: Master event NOT found for Base ID {$baseId}");
            }
        }

        // Only sync updates for known appointments (as per requirement)
        if (!$appointment) {
            Log::info("Google Webhook: Skipped event {$googleId} - Not found in CRM. (Checked exact ID and potential Base ID)");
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
        
        try {
            // Parse and convert to UTC
            $appointment->start_time = Carbon::parse($start)->setTimezone('UTC');
            $appointment->end_time = Carbon::parse($end)->setTimezone('UTC');
            
            $appointment->save();
            Log::info("Google Webhook: Successfully Updated appointment {$appointment->id}", [
                'new_title' => $title,
                'new_start' => $appointment->start_time,
                'new_end'   => $appointment->end_time
            ]);
        } catch (\Exception $e) {
            Log::error("Google Webhook: Error saving appointment {$appointment->id}", ['error' => $e->getMessage()]);
        }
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

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Tenant\Integration;
use App\Models\Tenant\CalendarAppointment;
use App\Models\Company;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Carbon\Carbon;

class OutlookCalendarWebhookController extends Controller
{
    public function handle(Request $request)
    {
        // 1. Validation Request
        if ($request->has('validationToken')) {
            return response($request->input('validationToken'), 200)
                ->header('Content-Type', 'text/plain');
        }

        // 2. Notifications payload
        $notifications = $request->input('value');
        if (!$notifications || !is_array($notifications)) {
            Log::warning("Outlook Webhook: Invalid payload", ['payload' => $request->all()]);
            return response()->json(['message' => 'Invalid payload'], 400);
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

        foreach ($notifications as $notification) {
            $this->processNotification($notification);
        }

        return response()->json(['message' => 'Processed']);
    }

    private function processNotification($notification)
    {
        $subscriptionId = $notification['subscriptionId'];
        $changeType = $notification['changeType']; // 'created', 'updated', 'deleted'
        $resourceData = $notification['resourceData'] ?? [];
        $outlookId = $resourceData['id'] ?? null;

        if (!$outlookId) return;

        // Find Appointment
        $appointment = CalendarAppointment::where('outlook_meeting_id', $outlookId)->first();
        if (!$appointment) return;

        if ($changeType === 'deleted') {
            Log::info("Outlook Webhook: Deleting appointment {$appointment->id} due to Outlook cancellation");
            $appointment->delete();
            return;
        }

        if ($changeType === 'updated') {
            $this->syncAppointmentDetails($appointment, $subscriptionId);
        }
    }
    
    private function syncAppointmentDetails(CalendarAppointment $appointment, $subscriptionId)
    {
         // Find Integration that owns this subscription
         $subKey = 'outlook_subscription_' . $subscriptionId;
         $integration = Integration::where('provider', 'outlook_calendar')
             ->where('key', $subKey)
             ->first();
             
         if (!$integration) {
             Log::warning("Outlook Webhook: Subscription Integration not found for ID {$subscriptionId}");
             return;
         }
         
         $userId = $integration->master_id;
         
         $credsIntegration = Integration::getDefault('outlook_calendar', $userId);
         if (!$credsIntegration) {
              $credsIntegration = Integration::where('provider', 'outlook_calendar')
                 ->where('master_id', $userId)
                 ->where('key', 'credentials')
                 ->first();
         }
         if (!$credsIntegration) return;
         
         $accessToken = $this->getAccessToken($credsIntegration);
         if (!$accessToken) return;
         
         $response = Http::withToken($accessToken)->get("https://graph.microsoft.com/v1.0/me/events/{$appointment->outlook_meeting_id}");
         
         if ($response->successful()) {
             $event = $response->json();
             
             $appointment->appointment_title = $event['subject'];
             
             // Clean body preview to remove Teams footer
             $rawBody = $event['bodyPreview'] ?? ($event['body']['content'] ?? '');
             $appointment->additional_info = $this->cleanOutlookBody($rawBody);
             
             $startIdx = $event['start']['dateTime'];
             $endIdx = $event['end']['dateTime'];
             
             $appointment->start_time = Carbon::parse($startIdx)->setTimezone('UTC');
             $appointment->end_time = Carbon::parse($endIdx)->setTimezone('UTC');
             
             $appointment->save();
             Log::info("Outlook Webhook: Updated appointment {$appointment->id}");
         } else {
             Log::error("Outlook Webhook: Fetch failed", ['error' => $response->body()]);
         }
    }
    
    /**
     * Remove auto-generated Teams/Outlook footers
     */
    private function cleanOutlookBody($text)
    {
        if (empty($text)) return '';

        // Remove "Microsoft Teams meeting" footer block
        // Matches "Microsoft Teams meeting" followed by "Join" or "Meeting ID" until end of string
        $text = preg_replace('/Microsoft Teams meeting\s+(?:Join|Click here to join|Meeting ID).*/s', '', $text);
        
        // Remove separator lines often added by Outlook
        $text = preg_replace('/________________________________________________________________________________.*/s', '', $text);

        return trim($text);
    }
    
    private function getAccessToken($integration) {
         try {
             $data = json_decode(Crypt::decryptString($integration->value), true);
             
             if (time() >= ($data['created'] + $data['expires_in'] - 60)) {
                 $refreshToken = $data['refresh_token'] ?? null;
                 if (!$refreshToken) return $data['access_token'];

                 $response = Http::asForm()->post(config('services.outlook_calendar.authority') . '/oauth2/v2.0/token', [
                    'client_id' => config('services.outlook_calendar.client_id'),
                    'client_secret' => config('services.outlook_calendar.client_secret'),
                    'refresh_token' => $refreshToken,
                    'grant_type' => 'refresh_token',
                 ]);
                 
                 if ($response->successful()) {
                     $newToken = $response->json();
                     $data['access_token'] = $newToken['access_token'];
                     $data['expires_in'] = $newToken['expires_in'];
                     $data['created'] = time();
                     if(isset($newToken['refresh_token'])) $data['refresh_token'] = $newToken['refresh_token'];
                     $integration->update(['value' => Crypt::encryptString(json_encode($data))]);
                 }
             }
             return $data['access_token'];
         } catch (\Exception $e) {
             Log::error("Outlook Token Refresh Failed: " . $e->getMessage());
             return null;
         }
    }
}
